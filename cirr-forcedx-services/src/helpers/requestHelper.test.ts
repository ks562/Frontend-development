import { Static, Type } from '@sinclair/typebox';

import { validateRequest } from './requestHelper';

const routeParametersSchema = Type.Object({
  name: Type.String({ minLength: 3 }),
});

type RouteParameters = Static<typeof routeParametersSchema>;

test('invalid route parameter returns error', () => {
  const result = validateRequest<{ params: RouteParameters }>(
    {
      params: {
        name: 'ay',
      },
    },
    Type.Object({
      params: routeParametersSchema,
    })
  );

  expect(result.error).toEqual({
    errors: [
      {
        field: 'params.name',
        error: 'must NOT have fewer than 3 characters',
      },
    ],
  });
});

test('valid route parameter returns validated value', () => {
  const result = validateRequest<{ params: RouteParameters }>(
    {
      params: {
        name: 'my-app',
      },
    },
    Type.Object({
      params: routeParametersSchema,
    })
  );

  expect(result.error).toBeNull();
  expect(result.value).toEqual({
    params: {
      name: 'my-app',
    },
  });
});

const queryParametersSchema = Type.Object({
  start: Type.Integer({ minimum: 0, default: 0 }),
  pageSize: Type.Integer({ minimum: 0, default: 10 }),
});

type QueryParameters = Static<typeof queryParametersSchema>;

test('invalid query parameters returns error', () => {
  const result = validateRequest<{ query: QueryParameters }>(
    {
      query: {
        pageSize: '50.1',
      },
    },
    Type.Object({
      query: queryParametersSchema,
    })
  );

  expect(result.error).toEqual({
    errors: [
      {
        field: 'query.pageSize',
        error: 'must be integer',
      },
    ],
  });
});

test('valid query parameters returns validated value', () => {
  const result = validateRequest<{ query: QueryParameters }>(
    {
      query: {
        start: '50',
      },
    },
    Type.Object({
      query: queryParametersSchema,
    })
  );

  expect(result.error).toBeNull();
  expect(result.value).toEqual({
    query: {
      start: 50,
      pageSize: 10,
    },
  });
});

const bodySchema = Type.Object({
  name: Type.String({ minLength: 3 }),
  nested: Type.Object({
    foo: Type.String({ minLength: 3 }),
    deeply: Type.Object({
      nested: Type.String({ minLength: 3 }),
    }),
  }),
});

type Body = Static<typeof bodySchema>;

test('invalid request body returns errors', () => {
  const result = validateRequest<{ body: Body }>(
    {
      body: {
        name: 'example',
        nested: {},
      },
    },
    Type.Object({
      body: bodySchema,
    })
  );

  expect(result.error).toEqual({
    errors: [
      {
        field: 'body.nested.foo',
        error: "must have required property 'foo'",
      },
      {
        field: 'body.nested.deeply',
        error: "must have required property 'deeply'",
      },
    ],
  });
});

test('valid request body returns validated value', () => {
  const result = validateRequest<{ body: Body }>(
    {
      body: {
        name: 'my-app',
        nested: {
          foo: 'bar',
          deeply: {
            nested: 'my value',
          },
        },
      },
    },
    Type.Object({
      body: bodySchema,
    })
  );

  expect(result.error).toBeNull();
  expect(result.value).toEqual({
    body: {
      name: 'my-app',
      nested: {
        foo: 'bar',
        deeply: {
          nested: 'my value',
        },
      },
    },
  });
});

test('invalid kitchen sink request returns errors', () => {
  const result = validateRequest<{
    params: RouteParameters;
    query: QueryParameters;
    body: Body;
  }>(
    {
      params: {},
      query: {
        start: '-1',
      },
      body: {
        name: 'example',
        nested: {},
      },
    },
    Type.Object({
      params: routeParametersSchema,
      query: queryParametersSchema,
      body: bodySchema,
    })
  );

  expect(result.error).toEqual({
    errors: [
      {
        field: 'params.name',
        error: "must have required property 'name'",
      },
      {
        field: 'query.start',
        error: 'must be >= 0',
      },
      {
        field: 'body.nested.foo',
        error: "must have required property 'foo'",
      },
      {
        field: 'body.nested.deeply',
        error: "must have required property 'deeply'",
      },
    ],
  });
});

test('valid kitchen sink request returns validated value', () => {
  const result = validateRequest<{
    params: RouteParameters;
    query: QueryParameters;
    body: Body;
  }>(
    {
      params: {
        name: 'my-app',
      },
      query: {
        start: '50',
      },
      body: {
        name: 'my-app',
        nested: {
          foo: 'bar',
          deeply: {
            nested: 'my value',
          },
        },
      },
    },
    Type.Object({
      params: routeParametersSchema,
      query: queryParametersSchema,
      body: bodySchema,
    })
  );

  expect(result.error).toBeNull();
  expect(result.value).toEqual({
    params: {
      name: 'my-app',
    },
    query: {
      start: 50,
      pageSize: 10,
    },
    body: {
      name: 'my-app',
      nested: {
        foo: 'bar',
        deeply: {
          nested: 'my value',
        },
      },
    },
  });
});
