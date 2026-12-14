terraform {
  required_version = ">= 1.5.0"
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
    random = {
      source  = "hashicorp/random"
      version = "~> 3.6"
    }
  }
}

provider "aws" {
  region = var.aws_region
}

resource "random_id" "bucket_suffix" {
  count       = var.frontend_bucket_name == "" ? 1 : 0
  byte_length = 4
}

resource "aws_s3_bucket" "hireloop_frontend" {
  bucket = var.frontend_bucket_name != "" ? var.frontend_bucket_name : "hireloop-frontend-${random_id.bucket_suffix[0].hex}"

  tags = {
    Name = "hireloop-frontend"
  }
}

resource "aws_s3_bucket_website_configuration" "hireloop_frontend_website" {
  bucket = aws_s3_bucket.hireloop_frontend.id

  index_document {
    suffix = "index.html"
  }

  error_document {
    key = "index.html"
  }
}

resource "aws_s3_bucket_public_access_block" "hireloop_frontend_pab" {
  bucket                  = aws_s3_bucket.hireloop_frontend.id
  block_public_acls       = false
  block_public_policy     = false
  ignore_public_acls      = false
  restrict_public_buckets = false
}

resource "aws_s3_bucket_policy" "hireloop_frontend_policy" {
  bucket     = aws_s3_bucket.hireloop_frontend.id
  depends_on = [aws_s3_bucket_public_access_block.hireloop_frontend_pab]

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Sid       = "PublicReadGetObject"
        Effect    = "Allow"
        Principal = "*"
        Action    = "s3:GetObject"
        Resource  = "${aws_s3_bucket.hireloop_frontend.arn}/*"
      }
    ]
  })
}

resource "aws_apigatewayv2_api" "hireloop_api" {
  name          = "hireloop-frontend-api"
  protocol_type = "HTTP"

  cors_configuration {
    allow_origins = ["*"]
    allow_methods = ["GET", "POST", "PUT", "DELETE", "OPTIONS"]
    allow_headers = ["*"]
  }

  tags = {
    Name = "hireloop-frontend-api"
  }
}

resource "aws_apigatewayv2_integration" "backend_proxy" {
  api_id             = aws_apigatewayv2_api.hireloop_api.id
  integration_type   = "HTTP_PROXY"
  integration_method = "ANY"
  integration_uri    = "${trimsuffix(trimspace(var.backend_api_url), "/")}/api/{proxy}"
}

resource "aws_apigatewayv2_route" "backend_route" {
  api_id    = aws_apigatewayv2_api.hireloop_api.id
  route_key = "ANY /api/{proxy+}"
  target    = "integrations/${aws_apigatewayv2_integration.backend_proxy.id}"
}

resource "aws_apigatewayv2_stage" "default" {
  api_id      = aws_apigatewayv2_api.hireloop_api.id
  name        = "$default"
  auto_deploy = true
}

resource "aws_cloudfront_distribution" "hireloop_frontend_cdn" {
  enabled             = true
  default_root_object = "index.html"

  origin {
    domain_name = aws_s3_bucket_website_configuration.hireloop_frontend_website.website_endpoint
    origin_id   = "S3-hireloop-frontend"

    custom_origin_config {
      http_port              = 80
      https_port             = 443
      origin_protocol_policy = "http-only"
      origin_ssl_protocols   = ["TLSv1.2"]
    }
  }

  default_cache_behavior {
    allowed_methods        = ["GET", "HEAD", "OPTIONS"]
    cached_methods         = ["GET", "HEAD"]
    target_origin_id       = "S3-hireloop-frontend"
    viewer_protocol_policy = "redirect-to-https"

    forwarded_values {
      query_string = false
      cookies {
        forward = "none"
      }
    }
  }

  custom_error_response {
    error_code         = 404
    response_code      = 200
    response_page_path = "/index.html"
  }

  restrictions {
    geo_restriction {
      restriction_type = "none"
    }
  }

  viewer_certificate {
    cloudfront_default_certificate = true
  }

  tags = {
    Name = "hireloop-frontend-cdn"
  }
}
