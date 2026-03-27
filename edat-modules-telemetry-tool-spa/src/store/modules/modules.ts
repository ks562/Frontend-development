// eslint-disable-next-line import/named
import { ActionContext, GetterTree, MutationTree, ActionTree } from "vuex";
import { RootState } from "../types";
import {
  ModulesState,
  ModulesMutations,
  Modules,
  ReleaseVersion,
} from "./types";
import callApi from "@/utils/callApi";

export const state = (): ModulesState => ({
  modules: [],
  modulesLoading: false,
  modulesError: false,
  modulesErrorMessage: "",
  releaseVersions: [],
  releaseVersionsLoading: false,
  releaseVersionsError: false,
  releaseVersionsErrorMessage: "",
});

export const getters: GetterTree<ModulesState, RootState> = {
  modules: (state) => state.modules,
  modulesLoading: (state) => state.modulesLoading,
  modulesError: (state) => state.modulesError,
  releaseVersions: (state) => state.releaseVersions,
  releaseVersionsLoading: (state) => state.releaseVersionsLoading,
  releaseVersionsError: (state) => state.releaseVersionsError,
};

export const actions: ActionTree<ModulesState, RootState> = {
  async fetchRepoModules(
    { commit }: ActionContext<ModulesState, RootState>,
    payload: { path: string }
  ) {
    commit(ModulesMutations.SET_MODULE_ERROR, false);
    commit(ModulesMutations.SET_MODULE_LOADING, true);
    try {
      const data = await callApi<Modules>(this.$axios, payload.path);
      commit(ModulesMutations.SET_MODULE_DATA, data);
      commit(ModulesMutations.SET_MODULE_LOADING, false);
    } catch (error: any) {
      handleError(error);
      commit(ModulesMutations.SET_MODULE_ERROR, true);
      commit(ModulesMutations.SET_MODULE_ERROR_MESSAGE, error);
      commit(ModulesMutations.SET_MODULE_LOADING, false);
    }
  },

  async fetchReleaseVersions(
    { commit }: ActionContext<ModulesState, RootState>,
    payload: { path: string }
  ) {
    commit(ModulesMutations.SET_RELEASEVERSIONS_ERROR, false);
    commit(ModulesMutations.SET_RELEASEVERSIONS_LOADING, true);
    try {
      const data = await callApi<ReleaseVersion>(this.$axios, payload.path);
      commit(ModulesMutations.SET_RELEASEVERSIONS_DATA, data);
      commit(ModulesMutations.SET_RELEASEVERSIONS_LOADING, false);
    } catch (error: any) {
      handleError(error);
      commit(ModulesMutations.SET_RELEASEVERSIONS_ERROR, true);
      commit(ModulesMutations.SET_RELEASEVERSIONS_ERROR_MESSAGE, error);
      commit(ModulesMutations.SET_RELEASEVERSIONS_LOADING, false);
    }
  },
};

const handleError = (err: any) => {
  if (err.response) {
    console.log(err.response.data);
    console.log(err.response.status);
    console.log(err.response.headers);
  } else if (err.request) {
    console.log(err.request);
  } else {
    console.log("Error:", err.message);
  }
};

export const mutations: MutationTree<ModulesState> = {
  [ModulesMutations.SET_MODULE_DATA]: (state, modules: Modules[]) =>
    (state.modules = modules),
  [ModulesMutations.SET_MODULE_LOADING]: (state, loading: boolean) =>
    (state.modulesLoading = loading),
  [ModulesMutations.SET_MODULE_ERROR]: (state, error: boolean) =>
    (state.modulesError = error),
  [ModulesMutations.SET_MODULE_ERROR_MESSAGE]: (state, errorMessage: string) =>
    (state.modulesErrorMessage = errorMessage),
  [ModulesMutations.SET_RELEASEVERSIONS_DATA]: (
    state,
    releaseVersions: ReleaseVersion[]
  ) => (state.releaseVersions = releaseVersions),
  [ModulesMutations.SET_RELEASEVERSIONS_LOADING]: (state, loading: boolean) =>
    (state.releaseVersionsLoading = loading),
  [ModulesMutations.SET_RELEASEVERSIONS_ERROR]: (state, error: boolean) =>
    (state.releaseVersionsError = error),
  [ModulesMutations.SET_RELEASEVERSIONS_ERROR_MESSAGE]: (
    state,
    errorMessage: string
  ) => (state.releaseVersionsErrorMessage = errorMessage),
};
