import React, { useCallback, useEffect, useState } from 'react'
import { Alert, Button, Form, Row } from 'react-bootstrap'
import useApi from '../../api';
import { Platform } from '../../models/Platform';
import { YammerPost } from '../../models/YammerPost';

export default function OutageNotification() {
  const api = useApi();
  const impactTypes: string[] = ['Known Impact', 'Unknown Impact'];
  const [impactType, setImpactType] = useState<string>(impactTypes[0]);

  const [titleText, setTitleText] = useState<string>('');

  const [selectPlatforms, setSelectPlatforms] = useState<Platform[]>([]);
  const [selectedPlatformName, setSelectedPlatformName] = useState<string>('');

  const issueTypes: string[] = ['Outage', 'Service Degredation'];
  const [issueType, setIssueType] = useState<string>(issueTypes[0]);

  const [vendorLinkText, setVendorLinkText] = useState<string>('');

  const [bodyText, setBodyText] = useState<string>('');

  const [error, setError] = useState<string>('');

  const fetchPlatforms = useCallback(async () => {
    try {
      const response = await api.getPlatforms();
      setSelectPlatforms(response.platforms);
      setSelectedPlatformName(response.platforms[0].name);
    } catch (error) {
      handleError(error);
    }
  }, [api])

  useEffect(() => {
    fetchPlatforms();
  }, [fetchPlatforms])


  const handleError = (err: Error) => {
    setError(err.message);
  };

  const submitButtonClickHandler = async () => {
    try {
      const yammerPost: YammerPost = {
        impactType: impactType,
        impactedTool: selectedPlatformName,
        titleText: titleText,
        typeOfIssue: issueType,
        vendorLink: vendorLinkText,
        bodyText: bodyText,
      }

      if (titleText !== '') {
        setTitleText('');
        setBodyText('');
        setVendorLinkText('');
        setError('');
        await api.postOutageNotification(yammerPost);
      }
      else {
        throw new Error("Must include title before submission")
      }
    } catch (err) {
      handleError(err);
    }
  };

  return (
    <div>
      {error !== '' && <Alert variant="danger">{ error }</Alert>}
      <Form>
        <Row>
          <Form.Group>
            <div key={`inline-radio`} className="mb-3">
              <Form.Check
                inline
                label="Known Impact"
                name="group1"
                type="radio"
                id={`inline-radio-1`}
                checked={impactType === impactTypes[0]}
                value={impactType}
                onClick={() => setImpactType(impactTypes[0])}
                />
                <Form.Check
                inline
                label="Unknown Impact"
                name="group1"
                type="radio"
                id={`inline-radio-2`}
                checked={impactType === impactTypes[1]}
                value={impactType}
                onClick={() => setImpactType(impactTypes[1])}
              />
            </div>
          </Form.Group>

          <Form.Group className="mb-3" controlId="exampleForm.ControlInput1">
            <Form.Label>Title</Form.Label>
              <Form.Control
              className="w-50"
              type="text"
              value={titleText}
              autoFocus
              onChange={(e) => setTitleText(e.target.value)}
              />
          </Form.Group>

          <Form.Group className="mb-3" controlId="exampleForm.ControlInput1">
            Select Platform
            <Form.Select
              className="w-50"
              aria-label="Default select example"
              value={selectedPlatformName}
              onChange={(e) => setSelectedPlatformName(e.target.value)}
            >
                {selectPlatforms.map((platform: Platform) => {
                  return (
                    <option key={platform.id} value={platform.name}>
                      {platform.name}
                    </option>
                )
              })}
            </Form.Select>
          </Form.Group>
        </Row>

        <Row>
           <Form.Group className="mb-3" controlId="exampleForm.ControlInput1">
            Select Type of Issue
            <Form.Select
              className="w-50"
              aria-label="Default select example"
              value={issueType}
              onChange={(e) => setIssueType(e.target.value)}
            >
              {
                issueTypes.map((issueType) => {
                  return (<option key={issueType} value={issueType}>{issueType}</option>)
                })
              }

           </Form.Select>
          </Form.Group>

          <Form.Group className="mb-3" controlId="exampleForm.ControlInput1">
            <Form.Label>Link to Vendor Link</Form.Label>
              <Form.Control
              className="w-50"
              type="text"
              value={vendorLinkText}
              autoFocus
              onChange={(e) => setVendorLinkText(e.target.value)}
              />
          </Form.Group>
        </Row>

        <Form.Group className="mb-3" controlId="exampleForm.ControlTextarea1">
          <Form.Label>Body</Form.Label>
            <Form.Control
            className="w-50"
            as="textarea"
            value={bodyText}
            autoFocus
            onChange={(e) => setBodyText(e.target.value)}
            rows={3}
            />
        </Form.Group>

        <Button onClick={submitButtonClickHandler}>Submit</Button>
      </Form>
    </div>
  )
}
