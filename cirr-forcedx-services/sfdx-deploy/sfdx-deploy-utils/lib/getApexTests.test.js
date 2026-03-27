const getApexTests = require('./getApexTests');

const lowercaseBasicAnnotation = `@istest
public class LowercaseBasicAnnotation {
  // The body of the class
}`;

const camelCaseBasicAnnotation = `@isTest
public class CamelCaseBasicAnnotation {
  // The body of the class
}`;

const annotationWithArguments = `@isTest(SeeAllData=true)
public class AnnotationWithArguments {
  // The body of the class
}`;

const spaceInAnnotation = `@ isTest
private class SpaceInAnnotation {
  // The body of the class
}`;

const privateTestClass = `@isTest
private class PrivateTestClass {
  // The body of the class
}`;

const globalTestClass = `@isTest
global class GlobalTestClass {
  // The body of the class
}`;

const virtualTestClass = `@isTest
public virtual class VirtualTestClass {
  // The body of the class
}`;

const abstractTestClass = `@isTest
public abstract class AbstractTestClass {
  // The body of the class
}`;

const withSharingTestClass = `@isTest
public with sharing class WithSharingTestClass {
  // The body of the class
}`;

const withoutSharingTestClass = `@isTest
public without sharing class WithoutSharingTestClass {
  // The body of the class
}`;

const inheritedSharingTestClass = `@isTest
public inherited sharing class InheritedSharingTestClass {
  // The body of the class
}`;

const commentBeforeAnnotation = `/*
 * This is a comment
 */
@isTest
public class CommentBeforeAnnotation {
  // The body of the class
}`;

const commentAfterAnnotation = `@isTest
/*
 * This is a comment
 */
public class CommentAfterAnnotation {
  // The body of the class
}`;

const singleLineCommentsAfterAnnotation = `
@isTest
// These
// Are
// Comments
public class SingleLineCommentsAfterAnnotation {
  // The body of the class
}
`;

const mixedCommentsAfterAnnotation = `@isTest
/*
 * This is a comment
 */
// This is also a comment
public class MixedCommentsAfterAnnotation {
  // The body of the class
}`;

test.each([
  ['LowercaseBasicAnnotation', lowercaseBasicAnnotation],
  ['CamelCaseBasicAnnotation', camelCaseBasicAnnotation],
  ['AnnotationWithArguments', annotationWithArguments],
  ['SpaceInAnnotation', spaceInAnnotation],
  ['PrivateTestClass', privateTestClass],
  ['GlobalTestClass', globalTestClass],
  ['VirtualTestClass', virtualTestClass],
  ['AbstractTestClass', abstractTestClass],
  ['WithSharingTestClass', withSharingTestClass],
  ['WithoutSharingTestClass', withoutSharingTestClass],
  ['InheritedSharingTestClass', inheritedSharingTestClass],
  ['CommentBeforeAnnotation', commentBeforeAnnotation],
  ['CommentAfterAnnotation', commentAfterAnnotation],
  ['SingleLineCommentsAfterAnnotation', singleLineCommentsAfterAnnotation],
  ['MixedCommentsAfterAnnotation', mixedCommentsAfterAnnotation],
])('properly finds %s test class from source code', (expectedClassName, sourceCode) => {
  expect(getApexTests(sourceCode)).toEqual([expectedClassName]);
});

const multipleTestClasses = `
// One
@isTest
public class TestOne {
  // The body of the class
}

// Two
@isTest
public class TestTwo {
  // The body of the class
}

public class NotATest {
  // The body of the class
}

// Three
@isTest
public class TestThree {
  // The body of the class
}`;

test('source code with multiple test classes returns test class names', () => {
  expect(getApexTests(multipleTestClasses)).toEqual(['TestOne', 'TestTwo', 'TestThree']);
});

const noTestClasses = `
public class NotATest {
  // The body of the class
}

public class AlsoNotATest {
  // The body of the class
}`;

test('source code without tests returns no test class names', () => {
  expect(getApexTests(noTestClasses)).toEqual([]);
});
