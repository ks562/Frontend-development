<template>
  <div id="app" class="theme-lilly">
    <ImsAppHeader :links="HEADER_LINKS" />
    <div id="page-container">
      <div id="main">
        <nuxt />
      </div>
    </div>
    <ImsAppFooter />
  </div>
</template>

<script lang="ts">
import { ImsAppFooter, ImsAppHeader } from "@elilillyco/ims-shared-components";

const HEADER_LINKS = [
  {
    type: "link",
    options: {
      text: "Home",
      to: "/",
    },
  },
  {
    type: "link",
    options: {
      text: "Logout",
      to: "/logout",
    },
  },
  {
    type: "link",
    options: {
      text: "Admin",
      to: "/admin",
    },
  },
];

export default {
  name: "LayoutDefault",
  components: {
    ImsAppFooter,
    ImsAppHeader,
  },
  data() {
    return {
      HEADER_LINKS,
    };
  },
};
</script>
