<template>
  <span :class="`status offered grow ${color}`" />
</template>

<script lang="ts">
import Vue from "vue";
export default Vue.extend({
  name: "StatusIcon",
  components: {},
  props: {
    color: {
      type: String,
      default: null,
    },
  },
});
</script>
