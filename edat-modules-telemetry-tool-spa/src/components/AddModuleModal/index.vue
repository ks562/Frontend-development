<template>
  <div>
    <div v-if="edatModulesLoading" class="loader-div minhieght">
      <ImsLoader />
    </div>
    <lds-modal id="add-module-modal">
      <h3 class="align-center">Add Fields</h3>
      <lds-form id="entryform">
        <div v-for="(entry, counter) in enteries" :key="counter" class="row">
          <div class="col-5 col-md-5">
            <lds-text-field
              v-model.lazy="entry.edatModule"
              type="text"
              name="moduleTextEntry"
              :rule-callbacks="{ existingModule: existingModuleFunction }"
              :invalid-messages="invalidMessages"
              rules="existingModule:ruleArg"
            >
              {{ `Add Module Name: ${entry.edatModule}` }}
            </lds-text-field>
          </div>

          <div class="col-5 col-md-5">
            <lds-text-field
              v-model.lazy="entry.repoName"
              type="text"
              name="repoTextEntry"
              :invalid-messages="invalidMessages"
              rules="existingModule:ruleArg"
            >
              {{ `Add Repository Name: ${entry.repoName}` }}
            </lds-text-field>
          </div>

          <div class="col-1 col-md-1">
            <lds-button
              ref="rm-entry-button"
              icon-button
              class="lds-data-table-download-button mt-4"
              @click="deleteTextEntry(counter)"
            >
              <lds-icon
                class="xs-icon"
                description="Download data to Excel format"
                inline
                label="Download to Excel format"
                name="close"
              />
            </lds-button>
          </div>
        </div>
        <div class="row mt-3">
          <div class="col-2 col-md-2">
            <lds-button
              ref="add-entry-button"
              class="mr-3"
              icon-button
              @click="addATextEntry()"
            >
              <lds-icon
                class="xs-icon"
                description="Add a module to the table"
                inline
                label="Add a module to the table"
                name="add-outlined"
              />
            </lds-button>
          </div>
          <span class="col-6 col-md-6"></span>
          <div>
            <lds-button
              ref="add-module-confirm-button"
              class="mr-3"
              compact
              type="submit"
            >
              Confirm
            </lds-button>
          </div>
          <div>
            <lds-button
              ref="add-module-cancel-button"
              class="mr-3"
              compact
              @click="handleModalCancelButtonClick()"
            >
              Cancel
            </lds-button>
          </div>
        </div>
      </lds-form>
    </lds-modal>
  </div>
</template>

<script lang="ts">
import Vue from "vue";
import { mapGetters, mapActions } from "vuex";

export default Vue.extend({
  name: "AddModuleModal",
  components: {},
  data() {
    return {
      enteries: [{ edatModule: "", repoName: "", operation: "insert" }],
      invalidMessages: {
        short: "module name too short",
        long: "module name too long",
        exists: "this module already exists",
        duplicate: "you have entered the same module twice",
      },
      // textValidationRules: {
      //   existingModule: (value: string, ruleArg: any) => {
      //     if (value.length < 3 || value.length > 30) return "short";
      //     if (value.length > 30) return "long";
      //     else if (
      //       this.enteries.map((entry) => entry.edatModule).includes(value)
      //     )
      //       return "exists";
      //     return true;
      //   },
      // },
    };
  },
  computed: {
    ...mapGetters("admin/modules", {
      edatModules: "edatModules",
      edatModulesLoading: "edatModulesLoading",
      edatModulesError: "edatModulesError",
      selectedEdatModule: "selectedEdatModule",
    }),
  },
  mounted() {
    this.busOn("form:success", ({ id }: any = {}) => {
      if (id !== false && id !== "entryform") return;
      this.handleModalConfirmButtonClick();
    });
  },
  methods: {
    ...mapActions("admin/modules", ["fetchData", "postData"]),
    existingModuleFunction(value: string) {
      if (value.length < 3) return "short";
      else if (value.length > 75) return "long";
      const edatModuleValues = this.edatModules.map(
        (module: any) => module.edatModule
      );
      if (edatModuleValues.includes(value)) return "exists";
      const entryValues = this.enteries.map((entry) => entry.edatModule);
      if (entryValues.filter((entry) => entry === value).length > 1)
        return "duplicate";
      return true;
    },

    handleModalConfirmButtonClick() {
      this.postData({
        path: "/insertmodule",
        body: this.enteries,
      }).then(() => this.fetchData({ path: "/listmodules" }));
      (this as any).busEmit("modal:hide", {
        id: "add-module-modal",
      });
      this.enteries = [{ edatModule: "", repoName: "", operation: "insert" }];
    },
    handleModalCancelButtonClick() {
      this.enteries = [{ edatModule: "", repoName: "", operation: "insert" }];
      (this as any).busEmit("modal:hide", {
        id: "add-module-modal",
      });
    },
    addAModule() {
      (this as any).busEmit("modal:show", {
        id: "add-module-modal",
      });
    },
    addATextEntry() {
      this.enteries.push({ edatModule: "", repoName: "", operation: "insert" });
    },
    deleteTextEntry(counter: number) {
      if (this.enteries.length !== 1) this.enteries.splice(counter, 1);
    },
  },
});
</script>

<style scoped>
.section-color {
  background-color: #f5f5f5;
}
.minhieght {
  display: flex;
  align-items: center;
  min-height: 700px;
}
</style>
