# Role for the update workflow (GitHub Actions OIDC). It can only replace files under api/ and
# invalidate this distribution.
data "aws_iam_policy_document" "github_actions_trust" {
  count = var.create_github_actions_role ? 1 : 0

  statement {
    actions = ["sts:AssumeRoleWithWebIdentity"]

    principals {
      type        = "Federated"
      identifiers = [var.github_oidc_provider_arn]
    }

    condition {
      test     = "StringEquals"
      variable = "token.actions.githubusercontent.com:aud"
      values   = ["sts.amazonaws.com"]
    }

    condition {
      test     = "StringEquals"
      variable = "token.actions.githubusercontent.com:sub"
      values   = var.github_oidc_subjects
    }
  }
}

data "aws_iam_policy_document" "github_actions" {
  count = var.create_github_actions_role ? 1 : 0

  statement {
    sid       = "ListBucket"
    actions   = ["s3:ListBucket"]
    resources = [aws_s3_bucket.this.arn]
  }

  statement {
    sid       = "WriteApiObjects"
    actions   = ["s3:PutObject", "s3:DeleteObject"]
    resources = ["${aws_s3_bucket.this.arn}/api/*"]
  }

  statement {
    sid       = "InvalidateCache"
    actions   = ["cloudfront:CreateInvalidation"]
    resources = [aws_cloudfront_distribution.this.arn]
  }
}

resource "aws_iam_role" "github_actions" {
  count = var.create_github_actions_role ? 1 : 0

  name                 = "${var.name}-github-actions"
  description          = "Assumed by the ${var.name} update workflow on GitHub Actions"
  assume_role_policy   = data.aws_iam_policy_document.github_actions_trust[0].json
  max_session_duration = 3600
  tags                 = var.tags

  lifecycle {
    precondition {
      condition     = var.github_oidc_provider_arn != null
      error_message = "github_oidc_provider_arn is required when create_github_actions_role is true."
    }
  }
}

resource "aws_iam_role_policy" "github_actions" {
  count = var.create_github_actions_role ? 1 : 0

  name   = "deploy"
  role   = aws_iam_role.github_actions[0].id
  policy = data.aws_iam_policy_document.github_actions[0].json
}
