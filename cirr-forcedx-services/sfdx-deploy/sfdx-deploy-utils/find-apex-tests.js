#!/usr/bin/env node

/*
 * Find Apex test classes within a directory.
 */

/* eslint-disable no-console */

const fs = require('fs/promises');
const path = require('path');

const getApexTests = require('./lib/getApexTests');

const exitCodes = {
  success: 0,
  fatalError: 1,
  usageError: 2,
  noClassFiles: 3,
  noTestClasses: 4,
};

// File and directory names to ignore
const IGNORE_FILES = new Set(['.git', '.github']);

function printUsage(exit = false) {
  const usage = 'usage: find-apex-tests APP_PATH';
  if (exit) {
    console.error(usage);
    process.exit(exitCodes.usageError);
  } else {
    console.log(usage);
  }
}

function parseOptions() {
  if (process.argv.length !== 3) {
    printUsage(true);
  }

  return {
    appPath: process.argv[2],
  };
}

/*
 * Find Apex class files.
 *
 * Recursively search in `appPath` for file names that end with ".cls".
 */
async function findApexClassFiles(appPath) {
  const testFiles = [];
  const subdirPromises = [];
  const entries = await fs.readdir(appPath, { withFileTypes: true });
  entries.forEach((entry) => {
    if (IGNORE_FILES.has(entry.name)) {
      return;
    }
    if (entry.isFile()) {
      if (entry.name.endsWith('.cls')) {
        const filePath = path.join(appPath, entry.name);
        testFiles.push(filePath);
      }
    } else if (entry.isDirectory()) {
      const subdirPath = path.join(appPath, entry.name);
      subdirPromises.push(findApexClassFiles(subdirPath));
    }
    // Don't follow symbolic links or other file-like entries.
  });
  const subdirTestFiles = await Promise.all(subdirPromises);
  return testFiles.concat(...subdirTestFiles);
}

/*
 * Check the contents for classes marked with the "@isTest" Apex
 * annotation and return their names.
 */
async function extractTestClassesFromFile(filePath) {
  const content = await fs.readFile(filePath, { encoding: 'utf8' });
  return getApexTests(content);
}

/*
 * Calls asynchrous `mapper` function on each item in the `items` array
 * and then reduces the results using a (synchronous) `reducer`
 * function.
 */
async function mapReduceAsync(items, mapper, reducer, initialValue) {
  const mapResult = await Promise.all(items.map(mapper));
  return mapResult.reduce(reducer, initialValue);
}

/*
 * Reducer function that turns an array of arrays into a flat array.
 */
function arrayConcatReducer(accumulator, current) {
  return accumulator.concat(current);
}

async function main() {
  const options = parseOptions();
  /* NOTE: We are finding test files by searching for the Apex "@isTest"
   * annotation. It is not enough to search for class files with "test"
   * in the name. For example, MICO has a file called
   * "MICO_TestScriptApprovalClass.cls" which does not contain Apex
   * tests and a file called "MICO_Project_Sprint_Role_DataFactory.cls",
   * which does contain Apex tests.
   */
  const classFiles = await findApexClassFiles(options.appPath);
  if (classFiles.length === 0) {
    console.error('[WARNING] No Apex class files found');
    process.exit(exitCodes.noClassFiles);
  }

  const testClasses = await mapReduceAsync(
    classFiles,
    extractTestClassesFromFile,
    arrayConcatReducer,
    []
  );
  console.log(testClasses.join(','));

  if (testClasses.length === 0) {
    console.error('[WARNING] No test classes files found');
    process.exit(exitCodes.noTestClasses);
  }
}

main().catch((err) => {
  const msg = err.stack || err.message;
  console.error(`[ERROR] ${msg}`);
  process.exit(exitCodes.fatalError);
});
