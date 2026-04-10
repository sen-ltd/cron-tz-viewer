#!/bin/bash
# Usage: ./deploy.sh <template-basename> [stage] [region]
#   template-basename: s3-bucket | cloudfront-distribution
#   stage:             dev (default) | prod
#   region:            ap-northeast-1 (default). CloudFront stacks also use ap-northeast-1;
#                      the ACM cert lives separately in us-east-1.
#
# Examples:
#   ./deploy.sh s3-bucket prod
#   ./deploy.sh cloudfront-distribution prod
#
# Requires: aws cli, sam cli, a configured `sen` profile with permission to
# create S3, CloudFront, Route53, and IAM resources.

set -euo pipefail

cd "$(dirname "$0")"

if [ -z "${1:-}" ]; then
  echo "Usage: $0 <template-basename> [stage] [region]" >&2
  echo "  template-basename: s3-bucket | cloudfront-distribution" >&2
  exit 1
fi

TEMPLATE="$1"
STAGE="${2:-dev}"
REGION="${3:-ap-northeast-1}"
PROJECT="cron-tz-viewer"

STACK_NAME="${PROJECT}-${TEMPLATE}-${STAGE}"

PARAMS="Stage=${STAGE}"
if [ "$TEMPLATE" = "cloudfront-distribution" ]; then
  PARAMS="${PARAMS} S3BucketStack=${PROJECT}-s3-bucket-${STAGE}"
  if [ -z "${ACM_CERT_ARN:-}" ]; then
    echo "ERROR: set ACM_CERT_ARN env var (wildcard *.sen.ltd cert in us-east-1)" >&2
    exit 1
  fi
  PARAMS="${PARAMS} AcmCertificateArn=${ACM_CERT_ARN}"
fi

sam deploy \
  --profile sen \
  --region "$REGION" \
  --stack-name "$STACK_NAME" \
  --template-file "templates/${TEMPLATE}.yml" \
  --capabilities CAPABILITY_IAM \
  --no-confirm-changeset \
  --no-fail-on-empty-changeset \
  --parameter-overrides $PARAMS
