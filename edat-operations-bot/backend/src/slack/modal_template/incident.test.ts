import buildIncidentModal from './incident';
import { prettyJson } from '../../jsonUtil';

test('can build incident modal', () => {
  const modal = buildIncidentModal('01234567891123456789212345678931');

  expect(prettyJson(modal)).toMatchSnapshot();
});

test('build incident modal with input values', () => {
  const modal = buildIncidentModal('01234567891123456789212345678931', {
    shortDescription: 'This is my description',
    impact: 'Medium',
    urgency: 'High',
    assignmentGroup: 'AWS-EDAT-SUPPORT',
  });

  expect(prettyJson(modal)).toMatchSnapshot();
});
