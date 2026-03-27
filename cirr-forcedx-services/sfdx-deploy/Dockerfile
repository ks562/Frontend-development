FROM elilillyco-lilly-docker.jfrog.io/salesforce/salesforcedx:latest-slim

ENV NODE_ENV=production

RUN apt-get update
RUN apt-get install -y npm

COPY install-aws-cli.sh /usr/local/bin/install-aws-cli
RUN install-aws-cli

COPY deploy.sh /usr/local/bin/deploy
COPY outer-deploy.sh /usr/local/bin/outer-deploy

COPY sfdx-deploy-utils /opt/sfdx-deploy-utils
WORKDIR /opt/sfdx-deploy-utils
RUN npm install
RUN ln -s /opt/sfdx-deploy-utils/log-wrapper.js /usr/local/bin/log-wrapper
RUN ln -s /opt/sfdx-deploy-utils/find-apex-tests.js /usr/local/bin/find-apex-tests

RUN useradd --create-home builder
USER builder
WORKDIR /home/builder

CMD outer-deploy
