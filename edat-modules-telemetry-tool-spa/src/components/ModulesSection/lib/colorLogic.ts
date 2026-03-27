import semver from "semver";
import { ReleaseVersion } from "./../../../store/modules/types";
import createEdatModuleLookupTable from "./edatModuleLookupTable";
import { StatusColors } from "@/components/StatusIcon/types";
import { Modules } from "@/store/modules/types";
import { DataColumn } from "@/utils/createAdminModuleRows/types";

export interface ModuleRow {
  id: DataColumn;
  status: DataColumn;
  repoName: DataColumn;
  edatModule: DataColumn;
  version: DataColumn;
  latestVersion: DataColumn;
  createdAt: DataColumn;
  updatedAt: DataColumn;
}

const statusIcon = (color: string) =>
  `<span class="status offered grow ${color}" />`;

const dataColumn = (data: string | number): DataColumn => {
  if (!data) {
    return { data: "N/A", display: "N/A" };
  }
  return {
    data,
    display: data,
  };
};

const statusColors = (color: StatusColors): DataColumn => {
  switch (color) {
    case StatusColors.GREEN:
      return {
        data: 1,
        display: statusIcon(color),
      };
    case StatusColors.YELLOW:
      return {
        data: 2,
        display: statusIcon(color),
      };
    case StatusColors.RED:
      return {
        data: 3,
        display: statusIcon(color),
      };
    case StatusColors.PURPLE:
      return {
        data: 4,
        display: statusIcon(color),
      };
  }
};

const createModuleRows = (
  modules: Modules[],
  releaseVersions: ReleaseVersion[]
): ModuleRow[] => {
  const edatModulesLookupTable = createEdatModuleLookupTable(releaseVersions);
  const repoTableRows = modules.map((module: Modules) => {
    let stoplightColor = statusColors(StatusColors.PURPLE);
    const releaseVersion = edatModulesLookupTable[module.edatModule];
    if (releaseVersion) {
      try {
        const moduleMajorVersion = semver.major(
          semver.minVersion(module.version) ?? "0.0.0"
        );
        const releaseVersionMajorVersion = semver.major(
          releaseVersion.latestVersion ?? "0.0.0"
        );

        if (moduleMajorVersion === releaseVersionMajorVersion) {
          stoplightColor = statusColors(StatusColors.GREEN);
        } else if (moduleMajorVersion === releaseVersionMajorVersion - 1) {
          stoplightColor = statusColors(StatusColors.YELLOW);
        } else {
          stoplightColor = statusColors(StatusColors.RED);
        }
      } catch (error) {
        // if the version number is a file path, semver.minVersion throws an error
        stoplightColor = statusColors(StatusColors.PURPLE);
      }
    }
    return {
      id: dataColumn(module.id),
      edatModule: dataColumn(module.edatModule),
      repoName: dataColumn(module.repoName),
      status: stoplightColor,
      version: dataColumn(module.version),
      latestVersion: dataColumn(releaseVersion?.latestVersion || "N/A"),
      createdAt: dataColumn(
        new Date(module.createdAt).toUTCString().replace(",", "")
      ),
      updatedAt: dataColumn(
        new Date(module.updatedAt).toUTCString().replace(",", "")
      ),
    };
  });

  return repoTableRows;
};

export default createModuleRows;
