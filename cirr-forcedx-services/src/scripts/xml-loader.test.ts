import {
  parseExceptionsXml,
  parseRegexXml,
  parseMetadataXml,
  parsePermissionsXml,
} from './xml-loader';

describe('Load Exceptions XML', () => {
  test('should load a generic exception without an expiration date', async () => {
    const exceptions = await parseExceptionsXml(`
<exceptions>
  <generics>
    <app>AUTO</app>
    <org>gso1</org>
    <type>ApexClass</type>
    <item>AUT_BadName</item>
    <approvedBy>Terry Polk</approvedBy>
    <justification>Will be renamed with next release.</justification>
    <expiresYyyyMmDd></expiresYyyyMmDd>
  </generics>
</exceptions>
`);
    expect(exceptions).toEqual({
      generics: [
        {
          app: 'AUTO',
          org: 'gso1',
          type: 'ApexClass',
          name: 'AUT_BadName',
          approvedBy: 'Terry Polk',
          justification: 'Will be renamed with next release.',
          expiresAt: null,
        },
      ],
      cxResults: [],
    });
  });

  test('should load a generic exception with an expiration date', async () => {
    const exceptions = await parseExceptionsXml(`
<exceptions>
  <generics>
    <app>AUTO</app>
    <org>gso1</org>
    <type>ApexClass</type>
    <item>AUT_BadName</item>
    <approvedBy>Terry Polk</approvedBy>
    <justification>Will be renamed with next release.</justification>
    <expiresYyyyMmDd>20221203</expiresYyyyMmDd>
  </generics>
</exceptions>
`);
    expect(exceptions).toEqual({
      generics: [
        {
          app: 'AUTO',
          org: 'gso1',
          type: 'ApexClass',
          name: 'AUT_BadName',
          approvedBy: 'Terry Polk',
          justification: 'Will be renamed with next release.',
          // NOTE: 11 is December in the `Date` constructor
          expiresAt: new Date(Date.UTC(2022, 11, 3)),
        },
      ],
      cxResults: [],
    });
  });

  test('should load a checkmarx exception without an expiration date', async () => {
    const exceptions = await parseExceptionsXml(`
<exceptions>
  <cxResults>
    <app>AUTO</app>
    <cxQueryName>Test_Methods_With_No_Assert</cxQueryName>
    <file>*</file>
    <line>*</line>
    <column>*</column>
    <approvedBy>Terry Polk</approvedBy>
    <justification>Allowing for this release.</justification>
    <expiresYyyyMmDd></expiresYyyyMmDd>
  </cxResults>
</exceptions>
`);
    expect(exceptions).toEqual({
      cxResults: [
        {
          app: 'AUTO',
          queryName: 'Test_Methods_With_No_Assert',
          file: '*',
          line: '*',
          column: '*',
          approvedBy: 'Terry Polk',
          justification: 'Allowing for this release.',
          expiresAt: null,
        },
      ],
      generics: [],
    });
  });

  test('should load a checkmarx exception with an expiration date', async () => {
    const exceptions = await parseExceptionsXml(`
<exceptions>
  <cxResults>
    <app>CMMS</app>
    <cxQueryName>Lightning_Stored_XSS</cxQueryName>
    <file>classes/CMMS_ListViewController.cls</file>
    <line>*</line>
    <column>*</column>
    <approvedBy>Rob Blackketter</approvedBy>
    <justification>RITM3048528: Temporary Exception added to allow deployment. Will confirm in the future that this is properly protected and should not throw CX Warning</justification>
    <expiresYyyyMmDd>20210716</expiresYyyyMmDd>
  </cxResults>
</exceptions>
`);
    expect(exceptions).toEqual({
      cxResults: [
        {
          app: 'CMMS',
          queryName: 'Lightning_Stored_XSS',
          file: 'classes/CMMS_ListViewController.cls',
          line: '*',
          column: '*',
          approvedBy: 'Rob Blackketter',
          justification:
            'RITM3048528: Temporary Exception added to allow deployment. Will confirm in the future that this is properly protected and should not throw CX Warning',
          // NOTE: 6 is July in the `Date` constructor
          expiresAt: new Date(Date.UTC(2021, 6, 16)),
        },
      ],
      generics: [],
    });
  });

  test('should load multiple exceptions and categorize them', async () => {
    const exceptions = await parseExceptionsXml(`
<exceptions>
  <generics>
    <app>GSOC</app>
    <org>gso1</org>
    <type>Permission</type>
    <item>GSO_Support_User.permissionset___DistributeFromPersWksp</item>
    <approvedBy>Ishaan Motwani</approvedBy>
    <justification>Legacy permission set</justification>
    <expiresYyyyMmDd></expiresYyyyMmDd>
  </generics>

  <cxResults>
    <app>PANG</app>
    <cxQueryName>Lightning_DOM_XSS</cxQueryName>
    <file>aura/PANG_ProjectAutoDistribute/PANG_ProjectAutoDistribute.cmp</file>
    <line>*</line>
    <column>*</column>
    <approvedBy>Rob Blackketter</approvedBy>
    <justification>INC9147371: Temporary Exception added to allow deployment. Will confirm in the future that this is properly protected.</justification>
    <expiresYyyyMmDd>20211029</expiresYyyyMmDd>
  </cxResults>

  <generics>
    <app>TPET</app>
    <org>gso1</org>
    <type>DestructiveChanges</type>
    <item>permitted</item>
    <approvedBy>Terry Polk</approvedBy>
    <justification>App-specific removals are validated by code.</justification>
    <expiresYyyyMmDd></expiresYyyyMmDd>
  </generics>

  <!-- This is a comment -->
  <cxResults>
    <app>TPET</app>
    <cxQueryName>Stored_XSS</cxQueryName>
    <file>pages/TPET_Home_Screen.page</file>
    <line>*</line>
    <column>*</column>
    <approvedBy>Rob Blackketter</approvedBy>
    <justification>RITM3237134: Temporary Exception added to allow deployment. Will confirm in the future that this is properly protected and should not throw CX Warning</justification>
    <expiresYyyyMmDd>20211010</expiresYyyyMmDd>
  </cxResults>
</exceptions>
`);
    expect(exceptions).toEqual({
      generics: [
        {
          app: 'GSOC',
          org: 'gso1',
          type: 'Permission',
          name: 'GSO_Support_User.permissionset___DistributeFromPersWksp',
          approvedBy: 'Ishaan Motwani',
          justification: 'Legacy permission set',
          expiresAt: null,
        },
        {
          app: 'TPET',
          org: 'gso1',
          type: 'DestructiveChanges',
          name: 'permitted',
          approvedBy: 'Terry Polk',
          justification: 'App-specific removals are validated by code.',
          expiresAt: null,
        },
      ],
      cxResults: [
        {
          app: 'PANG',
          queryName: 'Lightning_DOM_XSS',
          file: 'aura/PANG_ProjectAutoDistribute/PANG_ProjectAutoDistribute.cmp',
          line: '*',
          column: '*',
          approvedBy: 'Rob Blackketter',
          justification:
            'INC9147371: Temporary Exception added to allow deployment. Will confirm in the future that this is properly protected.',
          // NOTE: 9 is October in the `Date` constructor
          expiresAt: new Date(Date.UTC(2021, 9, 29)),
        },
        {
          app: 'TPET',
          queryName: 'Stored_XSS',
          file: 'pages/TPET_Home_Screen.page',
          line: '*',
          column: '*',
          approvedBy: 'Rob Blackketter',
          justification:
            'RITM3237134: Temporary Exception added to allow deployment. Will confirm in the future that this is properly protected and should not throw CX Warning',
          // NOTE: 9 is October in the `Date` constructor
          expiresAt: new Date(Date.UTC(2021, 9, 10)),
        },
      ],
    });
  });

  test('should throw error on generic exception with a expiration date that is too short', async () => {
    const resultPromise = parseExceptionsXml(`
  <exceptions>
    <generics>
      <app>GSOC</app>
      <org>gso1</org>
      <type>Permission</type>
      <item>GSO_Support_User.permissionset___DistributeFromPersWksp</item>
      <approvedBy>Ishaan Motwani</approvedBy>
      <justification>Legacy permission set</justification>
      <expiresYyyyMmDd>2021</expiresYyyyMmDd>
    </generics>
  </exceptions>
`);
    await expect(resultPromise).rejects.toThrow('Invalid expiration date "2021"');
  });

  test('should throw error on generic exception with an invalid expiration date', async () => {
    const resultPromise = parseExceptionsXml(`
  <exceptions>
    <generics>
      <app>GSOC</app>
      <org>gso1</org>
      <type>Permission</type>
      <item>GSO_Support_User.permissionset___DistributeFromPersWksp</item>
      <approvedBy>Ishaan Motwani</approvedBy>
      <justification>Legacy permission set</justification>
      <expiresYyyyMmDd>abcdefgh</expiresYyyyMmDd>
    </generics>
  </exceptions>
`);
    await expect(resultPromise).rejects.toThrow('Invalid expiration date "abcdefgh"');
  });

  test('should throw error on checkmarx exception with an expiration date that is too short', async () => {
    const resultPromise = parseExceptionsXml(`
  <exceptions>
    <cxResults>
      <app>TPET</app>
      <cxQueryName>Stored_XSS</cxQueryName>
      <file>pages/TPET_Home_Screen.page</file>
      <line>*</line>
      <column>*</column>
      <approvedBy>Rob Blackketter</approvedBy>
      <justification>RITM3237134: Temporary Exception added to allow deployment. Will confirm in the future that this is properly protected and should not throw CX Warning</justification>
      <expiresYyyyMmDd>2019</expiresYyyyMmDd>
    </cxResults>
  </exceptions>
`);
    await expect(resultPromise).rejects.toThrow('Invalid expiration date "2019"');
  });

  test('should throw error on checkmarx exception with an invalid expiration date', async () => {
    const resultPromise = parseExceptionsXml(`
  <exceptions>
    <cxResults>
      <app>TPET</app>
      <cxQueryName>Stored_XSS</cxQueryName>
      <file>pages/TPET_Home_Screen.page</file>
      <line>*</line>
      <column>*</column>
      <approvedBy>Rob Blackketter</approvedBy>
      <justification>RITM3237134: Temporary Exception added to allow deployment. Will confirm in the future that this is properly protected and should not throw CX Warning</justification>
      <expiresYyyyMmDd>ijklmnop</expiresYyyyMmDd>
    </cxResults>
  </exceptions>
`);
    await expect(resultPromise).rejects.toThrow('Invalid expiration date "ijklmnop"');
  });
});

describe('Load Regex XML', () => {
  test('should throw error on invalid regex pattern', async () => {
    const resultPromise = parseRegexXml(`
<regex>
  <packagePatterns>
    <pattern>^ApexClass___(?i)TEST(?-i)_PREFIX_.*</pattern>
    <description>Bad Regex Test</description>
    <approvedBy>Anonymous</approvedBy>
  </packagePatterns>
</regex>
`);
    await expect(resultPromise).rejects.toThrow(
      'Regex XML contains invalid pattern /^ApexClass___(?i)TEST(?-i)_PREFIX_.*/'
    );
  });

  test('should load a package Patterns', async () => {
    const regex = await parseRegexXml(`
<regex>
<packagePatterns>
<pattern>^(?!Profile)(?!Role).*___PREFIX($|[ _/].*)</pattern>
<description>Type:Any except Profile or Role, Name starts with PREFIX.</description>
<approvedBy>Terry Polk</approvedBy>
</packagePatterns>
</regex>
`);
    expect(regex).toEqual([
      {
        type: 'packagePatterns',
        pattern: '^(?!Profile)(?!Role).*___PREFIX($|[ _/].*)',
        description: 'Type:Any except Profile or Role, Name starts with PREFIX.',
        approvedBy: 'Terry Polk',
      },
    ]);
  });

  test('should load a Standarad Page Layout Skipped File Patterns', async () => {
    const regex = await parseRegexXml(`
<regex>
<standardPageLayoutSkippedFilePatterns>
    <pattern>.*__c-.*</pattern>
    <description>Page layouts based on custom objects.</description>
    <approvedBy>Terry Polk</approvedBy>
  </standardPageLayoutSkippedFilePatterns>
</regex>
`);
    expect(regex).toEqual([
      {
        type: 'standardPageLayoutSkippedFilePatterns',
        pattern: '.*__c-.*',
        description: 'Page layouts based on custom objects.',
        approvedBy: 'Terry Polk',
      },
    ]);
  });

  test('should load multiple patterns', async () => {
    const regex = await parseRegexXml(`
<regex>
<packagePatterns>
<pattern>^(?!Profile)(?!Role).*___PREFIX($|[ _/].*)</pattern>
<description>Type:Any except Profile or Role, Name starts with PREFIX.</description>
<approvedBy>Terry Polk</approvedBy>
</packagePatterns>
<standardPageLayoutSkippedFilePatterns>
    <pattern>.*__c-.*</pattern>
    <description>Page layouts based on custom objects.</description>
    <approvedBy>Terry Polk</approvedBy>
  </standardPageLayoutSkippedFilePatterns>
  <standardPageLayoutPatterns>
  <pattern>^WorkRewardFundType-Reward Fund Type Layout.layout$</pattern>
  <description>Standard object layout.</description>
  <approvedBy>Terry Polk</approvedBy>
</standardPageLayoutPatterns>
<webLinkPatterns>
<pattern>^(Account|Task).New$</pattern>
<description>Standard object standard webLinks.</description>
<approvedBy>Terry Polk</approvedBy>
</webLinkPatterns>
</regex>
`);
    expect(regex).toEqual([
      {
        type: 'packagePatterns',
        pattern: '^(?!Profile)(?!Role).*___PREFIX($|[ _/].*)',
        description: 'Type:Any except Profile or Role, Name starts with PREFIX.',
        approvedBy: 'Terry Polk',
      },
      {
        type: 'standardPageLayoutSkippedFilePatterns',
        pattern: '.*__c-.*',
        description: 'Page layouts based on custom objects.',
        approvedBy: 'Terry Polk',
      },
      {
        type: 'standardPageLayoutPatterns',
        pattern: '^WorkRewardFundType-Reward Fund Type Layout.layout$',
        description: 'Standard object layout.',
        approvedBy: 'Terry Polk',
      },
      {
        type: 'webLinkPatterns',
        pattern: '^(Account|Task).New$',
        description: 'Standard object standard webLinks.',
        approvedBy: 'Terry Polk',
      },
    ]);
  });
});

describe('Load SFDCMetadata XML', () => {
  test('should load metadata with children value', async () => {
    const regex = await parseMetadataXml(`
  <metadata>
  <types>
  <name>AssignmentRules</name>
  <dirName>assignmentRules</dirName>
  <suffix>assignmentRules</suffix>
  <hasMetaFile>false</hasMetaFile>
  <inFolder>false</inFolder>
  <children>AssignmentRule</children>
</types>
</metadata>
`);
    expect(regex).toEqual([
      {
        name: 'AssignmentRules',
        directoryName: 'assignmentRules',
        suffix: 'assignmentRules',
        hasMetaFile: false,
        inFolder: false,
        children: 'AssignmentRule',
      },
    ]);
  });

  test('should load metadata with out children value', async () => {
    const metadata = await parseMetadataXml(`
  <metadata>
  <types>
  <name>AssignmentRules</name>
  <dirName>assignmentRules</dirName>
  <suffix>assignmentRules</suffix>
  <hasMetaFile>false</hasMetaFile>
  <inFolder>false</inFolder>
  <children></children>
</types>
</metadata>
`);
    expect(metadata).toEqual([
      {
        name: 'AssignmentRules',
        directoryName: 'assignmentRules',
        suffix: 'assignmentRules',
        hasMetaFile: false,
        inFolder: false,
        children: null,
      },
    ]);
  });

  test('should throw error with an invalid hasMetaFile value', async () => {
    const metadata = parseMetadataXml(`
  <metadata>
  <types>
  <name>AssignmentRules</name>
  <dirName>assignmentRules</dirName>
  <suffix>assignmentRules</suffix>
  <hasMetaFile>abcde</hasMetaFile>
  <inFolder>false</inFolder>
  <children></children>
</types>
</metadata>
`);
    await expect(metadata).rejects.toThrow('Invalid value "abcde"');
  });
  test('should throw error with an invalid inFolder value', async () => {
    const metadata = parseMetadataXml(`
  <metadata>
  <types>
  <name>AssignmentRules</name>
  <dirName>assignmentRules</dirName>
  <suffix>assignmentRules</suffix>
  <hasMetaFile>false</hasMetaFile>
  <inFolder>abcde</inFolder>
  <children></children>
</types>
</metadata>
`);
    await expect(metadata).rejects.toThrow('Invalid value "abcde"');
  });

  test('should load mutliple values', async () => {
    const metadata = await parseMetadataXml(`
  <metadata>
  <types>
  <name>AssignmentRules</name>
  <dirName>assignmentRules</dirName>
  <suffix>assignmentRules</suffix>
  <hasMetaFile>false</hasMetaFile>
  <inFolder>false</inFolder>
  <children>AssignmentRule</children>
</types>
  <types>
  <name>AssignmentRules</name>
  <dirName>assignmentRules</dirName>
  <suffix>assignmentRules</suffix>
  <hasMetaFile>false</hasMetaFile>
  <inFolder>false</inFolder>
  <children></children>
</types>
</metadata>
`);
    expect(metadata).toEqual([
      {
        name: 'AssignmentRules',
        directoryName: 'assignmentRules',
        suffix: 'assignmentRules',
        hasMetaFile: false,
        inFolder: false,
        children: 'AssignmentRule',
      },
      {
        name: 'AssignmentRules',
        directoryName: 'assignmentRules',
        suffix: 'assignmentRules',
        hasMetaFile: false,
        inFolder: false,
        children: null,
      },
    ]);
  });
});

describe('Load Permissions XML', () => {
  test('should load permissions with guidanceNotes value', async () => {
    const permissions = await parsePermissionsXml(`
    <guidance>
    <permissions>
    <name>Create custom Badge Definitions</name>
    <apiName>CreateWorkBadgeDefinition</apiName>
    <description>Create custom badge definitions.</description>
    <rating>R</rating>
    <guidanceNotes>Should not be relevent for any project user</guidanceNotes>
    </permissions>
    </guidance>
`);
    expect(permissions).toEqual([
      {
        name: 'Create custom Badge Definitions',
        apiName: 'CreateWorkBadgeDefinition',
        description: 'Create custom badge definitions.',
        rating: 'R',
        notes: 'Should not be relevent for any project user',
      },
    ]);
  });

  test('should load permissions with out guidanceNotes value', async () => {
    const permissions = await parsePermissionsXml(`
    <guidance>
    <permissions>
    <name>Create custom Badge Definitions</name>
    <apiName>CreateWorkBadgeDefinition</apiName>
    <description>Create custom badge definitions.</description>
    <rating>R</rating>
    <guidanceNotes></guidanceNotes>
    </permissions>
    </guidance>
`);
    expect(permissions).toEqual([
      {
        name: 'Create custom Badge Definitions',
        apiName: 'CreateWorkBadgeDefinition',
        description: 'Create custom badge definitions.',
        rating: 'R',
        notes: null,
      },
    ]);
  });

  test('should load permissions with out rating value', async () => {
    const permissions = await parsePermissionsXml(`
    <guidance>
    <permissions>
    <name>Create custom Badge Definitions</name>
    <apiName>CreateWorkBadgeDefinition</apiName>
    <description>Create custom badge definitions.</description>
    <rating></rating>
    <guidanceNotes>Should not be relevent for any project user</guidanceNotes>
    </permissions>
    </guidance>
`);
    expect(permissions).toEqual([
      {
        name: 'Create custom Badge Definitions',
        apiName: 'CreateWorkBadgeDefinition',
        description: 'Create custom badge definitions.',
        rating: null,
        notes: 'Should not be relevent for any project user',
      },
    ]);
  });

  test('should load multiple values', async () => {
    const permissions = await parsePermissionsXml(`
    <guidance>
    <permissions>
    <name>Create custom Badge Definitions</name>
    <apiName>CreateWorkBadgeDefinition</apiName>
    <description>Create custom badge definitions.</description>
    <rating>R</rating>
    <guidanceNotes>Should not be relevent for any project user</guidanceNotes>
    </permissions>
    <permissions>
    <name>Create custom Badge Definitions</name>
    <apiName>CreateWorkBadgeDefinition</apiName>
    <description>Create custom badge definitions.</description>
    <rating>R</rating>
    <guidanceNotes></guidanceNotes>
    </permissions>
    <permissions>
    <name>Create custom Badge Definitions</name>
    <apiName>CreateWorkBadgeDefinition</apiName>
    <description>Create custom badge definitions.</description>
    <rating></rating>
    <guidanceNotes>Should not be relevent for any project user</guidanceNotes>
    </permissions>
    </guidance>
`);
    expect(permissions).toEqual([
      {
        name: 'Create custom Badge Definitions',
        apiName: 'CreateWorkBadgeDefinition',
        description: 'Create custom badge definitions.',
        rating: 'R',
        notes: 'Should not be relevent for any project user',
      },
      {
        name: 'Create custom Badge Definitions',
        apiName: 'CreateWorkBadgeDefinition',
        description: 'Create custom badge definitions.',
        rating: 'R',
        notes: null,
      },
      {
        name: 'Create custom Badge Definitions',
        apiName: 'CreateWorkBadgeDefinition',
        description: 'Create custom badge definitions.',
        rating: null,
        notes: 'Should not be relevent for any project user',
      },
    ]);
  });
});
