/*
 * OpenAPI 3.0.3 definition generator
 *
 * Create a OpenAPI 3.0.3 API definition using a code first approach.
 *
 * https://spec.openapis.org/oas/v3.0.3
 */

/* eslint-disable max-classes-per-file,no-use-before-define */

import { SchemaObject } from 'ajv';

interface OpenApiDocument {
  openapi: string;
  info: Info;
  servers?: Server[];
  paths: Paths;
  components?: Components;
  security?: SecurityRequirement[];
  tags?: Tag[];
  externalDocs?: ExternalDocumentation;
  // Keys starting with "x-" are vendor extensions
}

interface Info {
  title: string;
  description?: string;
  termsOfService?: string;
  contact?: Contact;
  license?: License;
  version: string;
  // Keys starting with "x-" are vendor extensions
}

interface Contact {
  name?: string;
  url?: string;
  email?: string;
  // Keys starting with "x-" are vendor extensions
}

interface License {
  name: string;
  url?: string;
  // Keys starting with "x-" are vendor extensions
}

interface Server {
  url: string;
  description?: string;
  variables?: Record<string, ServerVariable>;
  // Keys starting with "x-" are vendor extensions
}

interface ServerVariable {
  enum?: string[];
  default: string;
  description: string;
  // Keys starting with "x-" are vendor extensions
}

interface Components {
  schemas?: Record<string, Schema | Reference>;
  responses?: Record<string, Response | Reference>;
  parameters?: Record<string, Parameter | Reference>;
  examples?: Record<string, Example | Reference>;
  requestBodies?: Record<string, RequestBody | Reference>;
  headers?: Record<string, Header | Reference>;
  securitySchemes?: Record<string, SecurityScheme | Reference>;
  links?: Record<string, Link | Reference>;
  callbacks?: Record<string, Callback | Reference>;
  // Keys starting with "x-" are vendor extensions
}

interface Paths {
  [path: string]: PathItem;
  // Keys starting with "x-" are vendor extensions
}

type HttpMethod = 'get' | 'put' | 'post' | 'delete' | 'options' | 'head' | 'patch' | 'trace';

interface PathItem {
  $ref?: string;
  summary?: string;
  description?: string;
  get?: Operation;
  put?: Operation;
  post?: Operation;
  delete?: Operation;
  options?: Operation;
  head?: Operation;
  patch?: Operation;
  trace?: Operation;
  servers?: Server[];
  parameters?: (Parameter | Reference)[];
  // Keys starting with "x-" are vendor extensions
}

interface Operation {
  tags?: string[];
  summary?: string;
  description?: string;
  externalDocs?: ExternalDocumentation;
  operationId?: string;
  parameters?: (Parameter | Reference)[];
  requestBody?: RequestBody | Reference;
  responses: Responses;
  callbacks?: Record<string, Callback | Reference>;
  deprecated?: boolean;
  security?: SecurityRequirement[];
  servers?: Server[];
  // Keys starting with "x-" are vendor extensions
}

interface ExternalDocumentation {
  description?: string;
  url: string;
  // Keys starting with "x-" are vendor extensions
}

interface Parameter {
  // Fixed fields
  name: string;
  in: 'query' | 'header' | 'path' | 'cookie';
  description?: string;
  required?: boolean;
  deprecated?: boolean;
  allowEmptyValue?: boolean;

  // Schema
  style?: string; // See section 4.7.12.3 of OpenAPI spec
  explode?: boolean;
  allowReserved?: boolean;
  schema?: Schema | Reference;
  example?: any;
  examples?: Record<string, Example | Reference>;

  // Alterntaive to using schema
  content?: Record<string, MediaType>;

  // Keys starting with "x-" are vendor extensions
}

interface RequestBody {
  description?: string;
  content: Record<string, MediaType>;
  required?: boolean;
}

interface MediaType {
  schema?: Schema | Reference;
  example?: any;
  examples?: Record<string, Example | Reference>;
  encoding?: Record<string, Encoding>;
}

interface Encoding {
  contentType?: string;
  headers?: Record<string, Header | Reference>;
  style?: string; // See section 4.7.12.3 of OpenAPI spec
  explode?: boolean;
  allowReserved?: boolean;
}

interface Responses {
  default?: Response | Reference;
  [status: number]: Response | Reference;
  // Keys starting with "x-" are vendor extensions
}

interface Response {
  description: string;
  headers?: Record<string, Header | Reference>;
  content?: Record<string, MediaType>;
  links?: Record<string, Link | Reference>;
  // Keys starting with "x-" are vendor extensions
}

interface Callback {
  // See section 4.7.18.2 of the OpenAPI spec
  [expression: string]: PathItem;
  // Keys starting with "x-" are vendor extensions
}

interface Example {
  summary?: string;
  description?: string;
  value?: any;
  externalValue?: string;
  // Keys starting with "x-" are vendor extensions
}

interface Link {
  operationRef?: string;
  operationId?: string;
  parameters?: Record<string, any>;
  requestBody?: any;
  description?: string;
  server?: Server;
  // Keys starting with "x-" are vendor extensions
}

type Header = Omit<Parameter, 'name' | 'in'>;

interface Tag {
  name: string;
  description?: string;
  externalDocs?: ExternalDocumentation;
  // Keys starting with "x-" are vendor extensions
}

interface Reference {
  $ref: string;
}

type Schema = SchemaObject;

interface SecurityScheme {
  type: string;
  // Some of the following fields are required depending on `type`
  description?: string;
  name?: string;
  in?: string;
  scheme?: string;
  bearerFormat?: string;
  flows?: OauthFlows;
  openIdConnectUrl?: string;
  // Keys starting with "x-" are vendor extensions
}

interface OauthFlows {
  implicit?: OauthFlow;
  password?: OauthFlow;
  clientCredentials?: OauthFlow;
  authorizationCode?: OauthFlow;
}

interface OauthFlow {
  // Some of the following fields are required depending on the flow
  authorizationUrl?: string;
  tokenUrl?: string;
  refreshUrl?: string;
  scopes?: Record<string, string>;
}

interface SecurityRequirement {
  [name: string]: string[];
}

class OpenApiController {
  private readonly rootPath: string;
  private routes: Paths = {};

  constructor(rootPath = '') {
    this.rootPath = rootPath;
  }

  refRoute(path: string, ref: string): OpenApiController {
    this.routes[path] = {
      $ref: ref,
    };
    return this;
  }

  setSummary(path: string, value: string): OpenApiController {
    if (!this.routes[path]) {
      this.routes[path] = {};
    }
    this.routes[path].summary = value;
    return this;
  }

  setDescription(path: string, value: string): OpenApiController {
    if (!this.routes[path]) {
      this.routes[path] = {};
    }
    this.routes[path].description = value;
    return this;
  }

  route(method: HttpMethod, path: string, item: Operation): OpenApiController {
    if (!this.routes[path]) {
      this.routes[path] = {};
    }
    this.routes[path][method] = item;
    return this;
  }

  get(path: string, item: Operation): OpenApiController {
    return this.route('get', path, item);
  }

  put(path: string, item: Operation): OpenApiController {
    return this.route('put', path, item);
  }

  post(path: string, item: Operation): OpenApiController {
    return this.route('post', path, item);
  }

  delete(path: string, item: Operation): OpenApiController {
    return this.route('delete', path, item);
  }

  options(path: string, item: Operation): OpenApiController {
    return this.route('options', path, item);
  }

  head(path: string, item: Operation): OpenApiController {
    return this.route('head', path, item);
  }

  patch(path: string, item: Operation): OpenApiController {
    return this.route('patch', path, item);
  }

  trace(path: string, item: Operation): OpenApiController {
    return this.route('trace', path, item);
  }

  addServer(path: string, value: Server): OpenApiController {
    if (!this.routes[path]) {
      this.routes[path] = {};
    }
    const endpoint = this.routes[path];
    if (!endpoint.servers) {
      endpoint.servers = [];
    }
    endpoint.servers.push(value);
    return this;
  }

  addParameter(path: string, value: Parameter | Reference): OpenApiController {
    if (!this.routes[path]) {
      this.routes[path] = {};
    }
    const endpoint = this.routes[path];
    if (!endpoint.parameters) {
      endpoint.parameters = [];
    }
    endpoint.parameters.push(value);
    return this;
  }

  getPaths(): Paths {
    const entries = Object.entries(this.routes);
    const pathEntries = entries.map(([key, value]) => [this.rootPath + key, value]);
    return Object.fromEntries(pathEntries);
  }
}

export class OpenApi {
  private readonly openApiVersion: string = '3.0.3';
  private info: Info;
  private servers: Server[] = [];
  private controllers: OpenApiController[] = [];
  private components: Components = {};
  private securityRequirements: SecurityRequirement[] = [];
  private tags: Tag[] = [];
  private externalDocumentation: ExternalDocumentation | undefined;

  constructor() {
    this.info = {
      title: 'Example API',
      version: '1.0.0',
    };
  }

  setInfo(info: Partial<Info>): OpenApi {
    Object.assign(this.info, info);
    return this;
  }

  addServer(server: Server): OpenApi {
    this.servers.push(server);
    return this;
  }

  addController(rootPath = ''): OpenApiController {
    const controller = new OpenApiController(rootPath);
    this.controllers.push(controller);
    return controller;
  }

  addSchemaComponent(name: string, value: Schema | Reference): OpenApi {
    if (!this.components.schemas) {
      this.components.schemas = {};
    }
    this.components.schemas[name] = value;
    return this;
  }

  addResponseComponent(name: string, value: Response | Reference): OpenApi {
    if (!this.components.responses) {
      this.components.responses = {};
    }
    this.components.responses[name] = value;
    return this;
  }

  addParameterComponent(name: string, value: Parameter | Reference): OpenApi {
    if (!this.components.parameters) {
      this.components.parameters = {};
    }
    this.components.parameters[name] = value;
    return this;
  }

  addExampleComponent(name: string, value: Example | Reference): OpenApi {
    if (!this.components.examples) {
      this.components.examples = {};
    }
    this.components.examples[name] = value;
    return this;
  }

  addRequestBodyComponent(name: string, value: RequestBody | Reference): OpenApi {
    if (!this.components.requestBodies) {
      this.components.requestBodies = {};
    }
    this.components.requestBodies[name] = value;
    return this;
  }

  addHeaderComponent(name: string, value: Header | Reference): OpenApi {
    if (!this.components.headers) {
      this.components.headers = {};
    }
    this.components.headers[name] = value;
    return this;
  }

  addSecuritySchemeComponent(name: string, value: SecurityScheme | Reference): OpenApi {
    if (!this.components.securitySchemes) {
      this.components.securitySchemes = {};
    }
    this.components.securitySchemes[name] = value;
    return this;
  }

  addLinkComponent(name: string, value: Link | Reference): OpenApi {
    if (!this.components.links) {
      this.components.links = {};
    }
    this.components.links[name] = value;
    return this;
  }

  addCallbackComponent(name: string, value: Callback | Reference): OpenApi {
    if (!this.components.callbacks) {
      this.components.callbacks = {};
    }
    this.components.callbacks[name] = value;
    return this;
  }

  addSecurityRequirement(value: SecurityRequirement): OpenApi {
    this.securityRequirements.push(value);
    return this;
  }

  setExternalDocumentation(documentation: ExternalDocumentation) {
    this.externalDocumentation = documentation;
    return this;
  }

  toJSON(): OpenApiDocument {
    const paths: Paths = {};
    this.controllers.forEach((controller) => {
      Object.assign(paths, controller.getPaths());
    });

    return {
      openapi: this.openApiVersion,
      info: this.info,
      servers: this.servers,
      paths,
      components: this.components,
      security: this.securityRequirements,
      tags: this.tags,
      externalDocs: this.externalDocumentation,
    };
  }
}

const defaultApi = new OpenApi();
export default defaultApi;
