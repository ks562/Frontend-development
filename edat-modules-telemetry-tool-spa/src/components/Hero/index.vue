<template>
  <lds-hero
    :images="[]"
    :fallback-image="''"
    alt-text="Hero"
    class="background"
  >
    <div class="small-gap">
      <p class="h5">Welcome to the</p>
      <h1>Lilly Modules Telemetry Tool</h1>
      <p class="h4">Brought to you by EDAT</p>
    </div>
    <!-- <div>
      <div class="row justify-content-center">
        <div class="col-sm-3 xs-gap">
          <lds-loading-spinner v-if="loading" />
          <div v-if="!loading" class="h2 mb-0 mb-md-3">
            {{ count }}
          </div>
          <div>
            <span class="loading-indicator-container"> Content </span>
          </div>
        </div>
      </div>
    </div> -->
  </lds-hero>
</template>

<script lang="ts">
import Vue from "vue";

export default Vue.extend({
  name: "Hero",
  props: {
    count: {
      type: Number,
      default: 0,
    },
    loading: {
      type: Boolean,
      default: true,
    },
  },
});
</script>

<style scoped>
.background {
  background-color: rgb(0, 29, 39);
}
</style>
