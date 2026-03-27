export interface EdatModules {
  id?: string;
  repoName?: string;
  moduleName?: string;
  version?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface EdatModulesState {
  edatModules: EdatModules[];
  loading: boolean;
  error: boolean;
  errorMessage: string;
  selectedEdatModule: {
    id: string;
    repoName: string;
    edatModule: string;
    operation: string;
  };
}

export enum EdatModulesMutations {
  SET_EDATMODULE_DATA = "SET_EDATMODULE_DATA",
  SET_EDATMODULE_LOADING = "SET_EDATMODULE_LOADING",
  SET_EDATMODULE_ERROR = "SET_EDATMODULE_ERROR",
  SET_EDATMODULE_ERROR_MESSAGE = "SET_EDATMODULE_ERROR_MESSAGE",
  SET_SELECTED_EDATMODULE = "SET_SELECTED_EDATMODULE",
}
