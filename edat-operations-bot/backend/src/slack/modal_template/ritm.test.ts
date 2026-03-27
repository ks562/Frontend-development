import buildRitmModal from './ritm';
import { prettyJson } from '../../jsonUtil';

test('can build RITM modal', () => {
  const modal = buildRitmModal('01234567891123456789212345678931');

  expect(prettyJson(modal)).toMatchSnapshot();
});

test('build RITM modal with input values', () => {
  const modal = buildRitmModal('01234567891123456789212345678931', {
    platformOrTool: 'Artifactory',
    requestType: 'Information Required',
    shortDescription: 'Please provide information on how Artifactory caches packages.',
    deliveryLocation: 'Indianapolis',
  });

  expect(prettyJson(modal)).toMatchSnapshot();
});
