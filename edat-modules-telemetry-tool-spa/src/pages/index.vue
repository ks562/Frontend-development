/* eslint-disable camelcase */ /* eslint-disable camelcase */
<template>
  <div>
    <Hero :count="0" :loading="modulesLoading" />
    <div class="section grey-section">
      <div class="wrapper">
        <ModulesAboutSection />
      </div>
    </div>
    <div class="wrapper wrapper-padding">
      <ModulesSection />
    </div>
  </div>
</template>

<script lang="ts">
import Vue from "vue";
import { mapGetters } from "vuex";
import Hero from "../components/Hero/index.vue";
import ModulesAboutSection from "../components/ModulesAboutSection/index.vue";
import ModulesSection from "../components/ModulesSection/index.vue";

export default Vue.extend({
  components: {
    Hero,
    ModulesAboutSection,
    ModulesSection,
  },
  computed: {
    ...mapGetters("modules/modules", {
      modules: "modules",
      modulesLoading: "modulesLoading",
    }),
  },
});
</script>
