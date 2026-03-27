<template>
  <div>
    <div class="row justify-content-center">
      <div class="col-12 col-lg-8 align-center">
        <h2>Browse all Repos with Edat Modules</h2>
        <h3>
          This table shows all repositories that have edat modules in them. You
          are able to search using the search-box top right hand side of the
          table. All data points are searchable.
          <h5>Click the download button to download data in excel format.</h5>
        </h3>
        <h5>
          Major version number is categorized by status indicators:
          <br />
          <StatusIcon :color="colors.GREEN" />(Latest major version number),
          <StatusIcon :color="colors.YELLOW" />(Second latest major version
          number), <StatusIcon :color="colors.RED" />(Less than second latest
          major version number), <StatusIcon :color="colors.PURPLE" />(N/A).
        </h5>
      </div>
    </div>
    <ImsDataTable
      v-if="
        !modulesLoading &&
        !modulesError &&
        !releaseVersionsLoading &&
        !releaseVersionsError
      "
      id="modules-table"
      :columns="columns"
      compact
      mobile-styles
      :data-rows="rows"
      :use-download-button="true"
      :download-button-disabled="(modulesLoading, releaseVersionsLoading)"
      :file-name="fileName"
    />
    <div
      v-if="modulesLoading || releaseVersionsLoading"
      class="loader-div minhieght"
    >
      <ImsLoader />
    </div>
    <ImsErrorFallback v-if="modulesError && releaseVersionsError"
      >Error Fallback</ImsErrorFallback
    >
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
import { StatusColors } from "../StatusIcon/types";
import { columnHeaders } from "./lib/columnHeaders";
import createModuleRows, { ModuleRow } from "./lib/colorLogic";
export default Vue.extend({
  name: "ModulesSection",
  components: {
    ImsDataTable,
    ImsErrorFallback,
    ImsLoader,
  },
  data() {
    return {
      columns: columnHeaders,
      edatModulesLookUpTable: [],
      colors: StatusColors,
    };
  },
  computed: {
    ...mapGetters("modules/modules", {
      modules: "modules",
      modulesLoading: "modulesLoading",
      modulesError: "modulesError",
      releaseVersions: "releaseVersions",
      releaseVersionsLoading: "releaseVersionsLoading",
      releaseVersionsError: "releaseVersionsError",
    }),
    rows(): ModuleRow[] {
      return createModuleRows(this.modules, this.releaseVersions);
    },
    fileName() {
      return `edat_modules_usage_${new Date().toISOString().slice(0, 10)}`;
    },
  },
  async mounted() {
    await this.fetchReleaseVersions({ path: "/releaseversions" });
    await this.fetchRepoModules({ path: "/packagedetails" });
  },
  methods: {
    ...mapActions("modules/modules", [
      "fetchRepoModules",
      "fetchReleaseVersions",
    ]),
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
