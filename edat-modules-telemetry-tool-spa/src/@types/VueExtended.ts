import lodash from "lodash";
import { AuthFunctions } from "@elilillyco/spa_auth";

declare module "vue/types/vue" {
  // 3. Declare augmentation for Vue
  type BusOnEvent<E> = {
    name: string;
    id: string;
    event: { target: E };
  };
  interface Vue {
    $auth: AuthFunctions;
    renderLineChart: any;
    renderChart: any;
    busOn<E>(
      selection: string,
      callback: ({ event }: BusOnEvent<E>) => void
    ): void;
    busEmit(selection: string, payload: any): void;
    debouncedWatch: lodash.DebouncedFunc<any>;
  }
}
