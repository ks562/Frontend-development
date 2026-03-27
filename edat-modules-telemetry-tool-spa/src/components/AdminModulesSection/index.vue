<template>
  <div>
    <div class="row justify-content-center">
      <div class="col-12 col-lg-8 align-center">
        <h2>Browse all Edat Modules</h2>
        <h3>
          This table shows all repositories that are edat modules. You can use
          this table to delete modules from the local database.
          <h5>Click the download button to download data in excel format.</h5>
        </h3>
      </div>
    </div>
    <lds-button
      ref="download-button"
      class="lds-data-table-download-button mr-3"
      compact
      @click="downloadCSV()"
    >
      <slot>
        <span> Download </span>
      </slot>
      <lds-icon
        class="xs-icon"
        description="Download data to Excel format"
        inline
        label="Download to Excel format"
        name="download"
      />
    </lds-button>
    <lds-button
      ref="add-item-button"
      class="mr-3"
      compact
      @click="addAModule()"
    >
      <slot>
        <span> Add a module </span>
      </slot>
      <lds-icon
        class="xs-icon"
        description="Add a module to the table"
        inline
        label="Add a module to the table"
        name="add-outlined"
      />
    </lds-button>
    <ImsDataTable
      v-if="!edatModulesLoading && !edatModulesError"
      id="admin-modules-table"
      :columns="columns"
      compact
      mobile-styles
      :data-rows="rows"
      :custom-sort="customSort"
      :use-download-button="false"
      :download-button-disabled="edatModulesLoading"
      :file-name="fileName"
      @onRowClick="handleRowClick($event)"
    />
    <div v-if="edatModulesLoading" class="loader-div minhieght">
      <ImsLoader />
    </div>
    <ImsErrorFallback v-if="edatModulesError">Error Fallback</ImsErrorFallback>
    <lds-modal id="delete-module-modal">
      <h3 class="align-center">
        {{
          `Delete module ${selectedEdatModule.packageID}, ${selectedEdatModule.repoName}, ${selectedEdatModule.edatModule}?`
        }}
      </h3>
      <lds-button
        ref="delete-module-confirm-button"
        class="mr-3"
        compact
        @click="handleModalConfirmButtonClick()"
      >
        Confirm
      </lds-button>
      <lds-button
        ref="delete-module-cancel-button"
        class="mr-3"
        compact
        @click="handleModalCancelButtonClick()"
      >
        Cancel
      </lds-button>
    </lds-modal>
    <AddModuleModal />
  </div>
</template>

<script lang="ts">
import Vue from "vue";
import { mapGetters, mapActions } from "vuex";
import {
  ImsErrorFallback,
  ImsDataTable,
  ImsLoader,
} from "@elilillyco/ims-shared-components";
import AddModuleModal from "../AddModuleModal/index.vue";
import { columnHeaders } from "./lib/columnHeaders";
import createAdminModuleRows from "@/utils/createAdminModuleRows";
import { AdminModuleRow } from "@/utils/createAdminModuleRows/types";
import sortRows from "@/utils/sortRows";
import getTableValueCallback from "@/utils/getTableValueCallback";
import createCSV from "@/utils/csv";
import IMSCSV from "@/utils/csv/ClassIMSCSV";
import getRowValue from "@/utils/getRowValue";

export default Vue.extend({
  name: "AdminModulesSection",
  components: {
    ImsDataTable,
    ImsErrorFallback,
    ImsLoader,
    AddModuleModal,
  },
  data() {
    return {
      columns: columnHeaders,
    };
  },
  computed: {
    ...mapGetters("admin/modules", {
      edatModules: "edatModules",
      edatModulesLoading: "edatModulesLoading",
      edatModulesError: "edatModulesError",
      selectedEdatModule: "selectedEdatModule",
    }),
    rows(): AdminModuleRow[] {
      return createAdminModuleRows(this.edatModules);
    },
    fileName() {
      return `edat_modules_list_${new Date().toISOString().slice(0, 10)}`;
    },
    CSV(): IMSCSV {
      const defaultCSVdata = {
        headers: ["module id", "repo name", "module name"],
        rows: this.edatModules.map((module: any) => [
          module.packageID,
          module.repoName,
          module.edatModule,
        ]),
      };
      return createCSV(defaultCSVdata, this.fileName);
    },
  },
  mounted() {
    this.fetchData({ path: "/listmodules" });
  },
  methods: {
    ...mapActions("admin/modules", [
      "fetchData",
      "postData",
      "setSelectedEdatModule",
    ]),
    customSort(
      rows: AdminModuleRow[],
      headerField: string,
      ascDesc: "asc" | "desc"
    ) {
      return sortRows(rows, headerField, ascDesc, getTableValueCallback, true);
    },
    handleRowClick(row: any[]) {
      const packageID = getRowValue(row, columnHeaders, "packageID");
      const repoName = getRowValue(row, columnHeaders, "repoName");
      const edatModule = getRowValue(row, columnHeaders, "edatModule");
      const selectedEdatModule = {
        packageID,
        repoName,
        edatModule,
        operation: "delete",
      };
      this.setSelectedEdatModule(selectedEdatModule);
      (this as any).busEmit("modal:show", {
        id: "delete-module-modal",
      });
    },
    handleModalConfirmButtonClick() {
      this.postData({
        path: "/deletemodule",
        body: [this.selectedEdatModule],
      }).then(() => this.fetchData({ path: "/listmodules" }));
      (this as any).busEmit("modal:hide", {
        id: "delete-module-modal",
      });
      // post data
    },
    handleModalCancelButtonClick() {
      (this as any).busEmit("modal:hide", {
        id: "delete-module-modal",
      });
    },
    addAModule() {
      (this as any).busEmit("modal:show", {
        id: "add-module-modal",
      });
    },
    downloadCSV() {
      if (!this.CSV) return;
      this.CSV.download();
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
