/* eslint-disable camelcase */ /* eslint-disable camelcase */
<template>
  <div>
    <!-- <Hero :count="0" :loading="modulesLoading" /> -->
    <div class="section grey-section">
      <div class="wrapper">
        <AboutSection />
      </div>
    </div>
    <div class="wrapper wrapper-padding">
      <AdminModulesSection />
    </div>
  </div>
</template>

<script lang="ts">
import Vue from "vue";
import { mapGetters } from "vuex";
import AboutSection from "../components/ModulesAboutSection/index.vue";
import AdminModulesSection from "../components/AdminModulesSection/index.vue";

export default Vue.extend({
  components: {
    AboutSection,
    AdminModulesSection,
  },
  middleware: ["adminAccess"],
  computed: {
    ...mapGetters("modules/modules", {
      modules: "modules",
      modulesLoading: "modulesLoading",
    }),
  },
});
</script>
