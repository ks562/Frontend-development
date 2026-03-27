export interface Modules {
  id: number;
  repoName: string;
  edatModule: string;
  version: string;
  createdAt: string;
  updatedAt: string;
}

export interface ReleaseVersion {
  packageID: number;
  edatModule: string;
  repoName: string;
  createdAt: string;
  updatedAt: string;
  EDATModulesReleaseVersion: {
    id: number;
    packageID: number;
    edatModule: string;
    versionNo: string[];
    repoName: string;
    createdAt: string;
    updatedAt: string;
  };
}
export interface ModulesState {
  modules: Modules[];
  modulesLoading: boolean;
  modulesError: boolean;
  modulesErrorMessage: string;
  releaseVersions: ReleaseVersion[];
  releaseVersionsLoading: boolean;
  releaseVersionsError: boolean;
  releaseVersionsErrorMessage: string;
}

export enum ModulesMutations {
  SET_MODULE_DATA = "SET_MODULE_DATA",
  SET_MODULE_LOADING = "SET_MODULE_LOADING",
  SET_MODULE_ERROR = "SET_MODULE_ERROR",
  SET_MODULE_ERROR_MESSAGE = "SET_MODULE_ERROR_MESSAGE",
  SET_RELEASEVERSIONS_DATA = "SET_RELEASEVERSIONS_DATA",
  SET_RELEASEVERSIONS_LOADING = "SET_RELEASEVERSIONS_LOADING",
  SET_RELEASEVERSIONS_ERROR = "SET_RELEASEVERSIONS_ERROR",
  SET_RELEASEVERSIONS_ERROR_MESSAGE = "SET_RELEASEVERSIONS_ERROR_MESSAGE",
}
