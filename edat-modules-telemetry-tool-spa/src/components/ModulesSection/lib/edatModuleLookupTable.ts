import semver from "semver";
import { ReleaseVersion } from "./../../../store/modules/types";

interface EdatModuleLookupTable {
  [moduleName: string]: {
    latestVersion: string | null;
    secondLatestVersion: string | null;
  };
}

export function createEdatModuleLookupTable(
  releaseVersions: ReleaseVersion[]
): EdatModuleLookupTable {
  const edatModulesLookupTable = Object.fromEntries(
    releaseVersions.map((releaseVersion: ReleaseVersion) => [
      releaseVersion.edatModule,
      {
        latestVersion: semver.valid(
          semver.coerce(releaseVersion.EDATModulesReleaseVersion.versionNo[0])
        ),
        secondLatestVersion: semver.valid(
          semver.coerce(releaseVersion.EDATModulesReleaseVersion.versionNo[1])
        ),
      },
    ])
  );
  return edatModulesLookupTable;
}

export default createEdatModuleLookupTable;
