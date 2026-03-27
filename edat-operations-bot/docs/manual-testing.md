# Manual Testing

## Obtaining a Token to Test the API

The API can be manually tested using a tool like [Postman](https://www.postman.com/), but this requires an API token.
You can obtain a token from the Operations Bot frontend using the following procedure:

1. Navigate to the Operations Bot frontend and login with Lilly SSO.
2. Open developer tools (Chrome or Edge).
3. Click on the "Application" tab. You may need to click the "+" button to add this tab if you don't see it.
4. Under "Storage" in the sidebar, expand "Session Storage".
5. Click on the session storage for the frontend's domain.
6. Find the entry with `credentialType` set to `IdToken`.
7. Copy the `secret` value.
8. Paste the ID token into the Bearer authentication field of Postman or whatever tool you are using. This token is usually good for one hour.
