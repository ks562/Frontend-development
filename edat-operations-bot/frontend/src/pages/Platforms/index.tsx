import { FormEvent, useState } from 'react';
import { Alert, Button, Form, Modal } from 'react-bootstrap';
import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query';

import useApi from '../../api';
import AssignmentGroupDropdown from '../../components/AssignmentGroupDropdown/AssignmentGroupDropdown';
import ListingCards from '../../components/ListingCards/ListingCards';
import CardsPagination from '../../components/CardsPagination/CardsPagination';
import { getErrorMessage, trimEditedInput } from '../../helper';
import { AssignmentGroup } from '../../models/AssignmentGroup';
import { PaginationInfo } from '../../models/PaginationInfo';

type PlatformCreateFormProps = {
  isCardModalDisplayed: boolean;
  onClose(): void;
};

type PlatformCreateFormData = {
  name: string;
  assignmentGroup: AssignmentGroup;
};

function PlatformCreateForm(props: PlatformCreateFormProps) {
  const { isCardModalDisplayed, onClose } = props;
  const api = useApi();
  const queryClient = useQueryClient();

  // Form fields
  const [name, setName] = useState<string>('');
  const [assignmentGroup, setAssignmentGroup] = useState<AssignmentGroup | undefined>(undefined);

  const mutation = useMutation(
    (input: PlatformCreateFormData) => {
      const trimmedName = trimEditedInput(input.name);
      setName(trimmedName);
      setAssignmentGroup(input.assignmentGroup);

      return api.createPlatform(trimmedName, input.assignmentGroup.id);
    },
    {
      onSuccess: () => {
        queryClient.invalidateQueries(['platforms']);
        resetAndClose();
      },
    }
  );

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!assignmentGroup) {
      throw Error('No assignment group selected');
    }
    mutation.mutate({ name, assignmentGroup });
  };

  const resetAndClose = () => {
    setName('');
    setAssignmentGroup(undefined);
    mutation.reset();
    onClose();
  };

  return (
    <Modal show={isCardModalDisplayed} onHide={resetAndClose} backdrop="static" keyboard={false}>
      <Form onSubmit={onSubmit}>
        <Modal.Header>
          <Modal.Title>Create Platform</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {mutation.isLoading ? <Alert variant="primary">Saving...</Alert> : null}
          {mutation.isError ? (
            <Alert variant="danger">
              <Alert.Heading>Something went wrong...</Alert.Heading>
              <p>{getErrorMessage(mutation.error)}</p>
            </Alert>
          ) : null}
          <Form.Group className="mb-3" controlId="exampleForm.ControlInput1">
            <Form.Label>Name</Form.Label>
            <Form.Control
              type="text"
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </Form.Group>
          <Form.Group className="mb-3" controlId="exampleForm.ControlInput2">
            <Form.Label>Assignment Group</Form.Label>
            <AssignmentGroupDropdown value={assignmentGroup} onChange={setAssignmentGroup} />
          </Form.Group>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="primary" type="submit">
            Save
          </Button>
          <Button variant="secondary" onClick={resetAndClose}>
            Close
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  );
}

export default function Platforms() {
  const api = useApi();

  const [isCardModalDisplayed, setIsCardModalDisplayed] = useState<boolean>(false);
  const [cursor, setCursor] = useState<number>(0);
  const [pagination, setPagination] = useState<PaginationInfo>({
    pageSize: 10,
    next: null,
    previous: null,
  });

  const {
    data: platformsPage,
    isLoading,
    isSuccess,
    error,
  } = useQuery(
    ['platforms', cursor],
    () => {
      return api.getPlatforms(cursor);
    },
    {
      onSuccess: (data) => setPagination(data.pagination),
    }
  );

  if (isLoading) {
    return <div>Loading...</div>;
  }

  if (isSuccess) {
    return (
      <div>
        <ListingCards
          cards={platformsPage.platforms.map((platform) => ({
            id: platform.id,
            title: platform.name,
            link: `/platforms/${platform.id}`,
          }))}
        />
        <div>
          <Button variant="success" onClick={() => setIsCardModalDisplayed(true)}>
            Create a Platform
          </Button>
        </div>
        <CardsPagination
          pagination={pagination}
          onPageChange={(newCursor) => setCursor(newCursor)}
        />
        <PlatformCreateForm
          isCardModalDisplayed={isCardModalDisplayed}
          onClose={() => setIsCardModalDisplayed(false)}
        />
      </div>
    );
  }

  if (error instanceof Error) {
    return <div>Failed to load platforms: {error.message}</div>;
  }

  return <div>Failed to load platforms</div>;
}
