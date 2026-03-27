/* Regular expression to match a class definition that has the @isTest
 * annotation.
 *
 * Class syntax documentation: https://developer.salesforce.com/docs/atlas.en-us.apexcode.meta/apexcode/apex_classes_defining.htm
 *
 * NOTE: The Apex programming language is case insensitive
 */
const apexTestDecoratorRegex = new RegExp(
  [
    // IsTest Annotation
    /@\s*isTest(?:\s*\([^)]*\))?/,
    // Zero or more comments
    /(?:(?:\s*\/\*[\s\S]*\*\/)|(?:\s*\/\/.*\n))*/,
    // Access modifier (required)
    /\s*(?:public|private|global)/,
    // Declaration modifier (optional)
    /(?:\s+(?:virtual|abstract))?/,
    // Sharing keyword (optional)
    /(?:\s+(?:with|without|inherited)\s+sharing)?/,
    // Class declaration
    /\s+class\s+(\w+)/,
  ]
    .map((r) => r.source)
    .join(''),
  'gi'
);

/*
 * Check the contents for classes marked with the "@isTest" Apex
 * annotation and return their names.
 */
function getApexTests(sourceCode) {
  const matches = Array.from(sourceCode.matchAll(apexTestDecoratorRegex));
  return matches.map((match) => match[1]);
}

module.exports = getApexTests;
