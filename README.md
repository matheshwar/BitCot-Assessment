# Serverless GraphQL on AWS

```mermaid
flowchart LR
  U[Browser] -->|HTTPS| CF[CloudFront] --> S3[(S3: React)]
  U -->|GraphQL + WebSocket| AS[AppSync]
  AS --> L1[Lambda: items]
  AS --> L2[Lambda: addItem]
  L2 --> ALB[Internal ALB] --> F[ECS Fargate: Apollo]
  L1 --> DB[(RDS PostgreSQL)]
  F --> DB
  F --> SM[Secrets Manager]
  L1 --> SM
  GH[GitHub Actions] -->|OIDC| AWS[CloudFormation / ECR]
  L1 & L2 & F & DB --> CW[CloudWatch] --> SNS[Email alerts]
```

## Deploy
1. In AWS IAM, add the GitHub OIDC provider (`token.actions.githubusercontent.com`, audience `sts.amazonaws.com`).
2. Create a deploy role trusting only `repo:<owner>/<repo>:environment:production`. It needs rights for CloudFormation, IAM roles, VPC/EC2, RDS, ECS, ECR, ELB, Lambda, CodeDeploy, AppSync, S3, CloudFront, CloudWatch, Logs, SNS, Application Auto Scaling and Secrets Manager.
3. In GitHub, create environment `production` (add a required reviewer). Set secret `AWS_ROLE_ARN` and variables `AWS_REGION`, `ALERT_EMAIL`.
4. Push to `main`, then confirm the SNS email.

## Test
Open the `Site:` URL from the workflow log. Add an item in one tab; it should appear in a second tab.

## Security
- RDS and the GraphQL server are in private subnets; security groups allow only the calling tier.
- The DB password is generated and rotated by RDS in Secrets Manager. Runtime roles can read that one secret.
- GitHub uses short-lived OIDC credentials, so no AWS keys are stored.
- S3 is private and served only through CloudFront (OAC) over HTTPS.

## Database
PostgreSQL 16, encrypted, snapshot on delete. The server creates the `items` table at startup.

## CI/CD and rollback
- Pipeline: test and build, push image, `sam deploy`, publish frontend.
- Lambda: 10% canary for 5 minutes; the error alarm triggers automatic rollback.
- ECS: deployment circuit breaker restores the last healthy task set.
- Infrastructure: CloudFormation rolls back a failed update.
- Frontend: revert the commit and let the pipeline redeploy.

## Monitoring and scaling
Alarms cover Lambda errors, latency and invocations, DB connections and ECS CPU. ECS scales from 1 to 4 tasks at 60% CPU, Lambda scales per request, and RDS storage grows to 100 GB.

## Known limits (next steps)
- AppSync uses an API key that ships in the frontend. Use Cognito for real users.
- ALB traffic is HTTP inside the VPC. Add ACM and HTTPS for in-transit encryption.
- Single NAT gateway, single task minimum and single-AZ RDS, to keep cost low. No read replica.
