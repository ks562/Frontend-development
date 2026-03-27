import { ActionContext, GetterTree, MutationTree, ActionTree } from "vuex";
import { RootState } from "../types";
import { EdatModulesState, EdatModulesMutations, EdatModules } from "./types";
import callApi from "@/utils/callApi";
import sendData from "@/utils/sendData";

export const state = (): EdatModulesState => ({
  edatModules: [],
  loading: false,
  error: false,
  errorMessage: "",
  selectedEdatModule: { id: "", repoName: "", edatModule: "", operation: "" },
});

export const getters: GetterTree<EdatModulesState, RootState> = {
  edatModules: (state) => state.edatModules,
  edatModulesLoading: (state) => state.loading,
  edatModulesError: (state) => state.error,
  selectedEdatModule: (state) => state.selectedEdatModule,
};

export const actions: ActionTree<EdatModulesState, RootState> = {
  setSelectedEdatModule(
    { commit }: ActionContext<EdatModulesState, RootState>,
    selectedEdatModule
  ) {
    commit(EdatModulesMutations.SET_SELECTED_EDATMODULE, selectedEdatModule);
  },
  async fetchData(
    { commit }: ActionContext<EdatModulesState, RootState>,
    payload: { path: string }
  ) {
    commit(EdatModulesMutations.SET_EDATMODULE_ERROR, false);
    commit(EdatModulesMutations.SET_EDATMODULE_LOADING, true);
    try {
      const data = await callApi<EdatModules>(this.$axios, payload.path);
      commit(EdatModulesMutations.SET_EDATMODULE_DATA, data);
      commit(EdatModulesMutations.SET_EDATMODULE_LOADING, false);
    } catch (error: any) {
      /* eslint-disable no-console */
      console.log(error);
      if (error.response.status === 401) this.$router.go(0);

      commit(EdatModulesMutations.SET_EDATMODULE_ERROR, true);
      commit(EdatModulesMutations.SET_EDATMODULE_ERROR_MESSAGE, error);
      commit(EdatModulesMutations.SET_EDATMODULE_LOADING, false);
    }
  },
  async postData(
    { commit }: ActionContext<EdatModulesState, RootState>,
    payload: { path: string; body: any }
  ) {
    try {
      const data = await sendData<any>(this.$axios, payload);
      console.log(data);
    } catch (error: any) {
      /* eslint-disable no-console */
      console.log(error);
      if (error.response.status === 401) this.$router.go(0);

      commit(EdatModulesMutations.SET_EDATMODULE_ERROR, true);
      commit(EdatModulesMutations.SET_EDATMODULE_ERROR_MESSAGE, error);
      commit(EdatModulesMutations.SET_EDATMODULE_LOADING, false);
    }
  },
};

export const mutations: MutationTree<EdatModulesState> = {
  [EdatModulesMutations.SET_EDATMODULE_DATA]: (state, modules: EdatModules[]) =>
    (state.edatModules = modules),
  [EdatModulesMutations.SET_EDATMODULE_LOADING]: (state, loading: boolean) =>
    (state.loading = loading),
  [EdatModulesMutations.SET_EDATMODULE_ERROR]: (state, error: boolean) =>
    (state.error = error),
  [EdatModulesMutations.SET_EDATMODULE_ERROR_MESSAGE]: (
    state,
    errorMessage: string
  ) => (state.errorMessage = errorMessage),
  [EdatModulesMutations.SET_SELECTED_EDATMODULE]: (state, selectedEdatModule) =>
    (state.selectedEdatModule = selectedEdatModule),
};
