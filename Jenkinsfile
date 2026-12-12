// AngkorGate Site (Showcase Web + M-Press Docs) — Declarative Jenkins CI/CD Pipeline
// Replaces GitHub Actions CI & Docker builds while pushing production images to GHCR (ghcr.io/whospiko/*).
// Zero host Node/pnpm/mpress dependency: all builds, lint/tsc checks, and M-Press checks run inside Docker.

pipeline {
    agent { label 'docker-agent' }

    options {
        buildDiscarder(logRotator(numToKeepStr: '20', artifactNumToKeepStr: '5'))
        timestamps()
        timeout(time: 30, unit: 'MINUTES')
    }

    parameters {
        booleanParam(
            name: 'PUSH_TO_GHCR',
            defaultValue: true,
            description: 'Push built images to GitHub Container Registry (ghcr.io)'
        )
        string(
            name: 'SITE_URL',
            defaultValue: 'https://angkorgate.example.com',
            description: 'Public URL for showcase web (NEXT_PUBLIC_SITE_URL & SHOWCASE_URL)'
        )
        string(
            name: 'DOCS_URL',
            defaultValue: 'https://doc-angkorgate.example.com',
            description: 'Public URL for M-Press docs (NEXT_PUBLIC_DOCS_URL & DOCS_BASE_URL)'
        )
        string(
            name: 'IMAGE_TAG',
            defaultValue: '',
            description: 'Optional custom image tag override (e.g. 0.2.0 or homelab)'
        )
        booleanParam(
            name: 'MULTI_ARCH',
            defaultValue: false,
            description: 'Build and push multi-arch (linux/amd64,linux/arm64) via docker buildx'
        )
        booleanParam(
            name: 'RUN_SMOKE_TEST',
            defaultValue: true,
            description: 'Boot 2-container stack on isolated bridge network and verify HTTP 200 endpoints'
        )
    }

    environment {
        REGISTRY         = 'ghcr.io'
        WEB_IMAGE        = 'ghcr.io/whospiko/angkorgate-site-web'
        DOC_IMAGE        = 'ghcr.io/whospiko/angkorgate-site-doc'
        DOCKER_BUILDKIT  = '1'

        // Per-build identifiers so concurrent Jenkins builds never collide on networks, containers, or tags
        CI_NET           = "angkorgate-site-ci-${env.BUILD_NUMBER}"
        CI_WEB_CONTAINER = "angkorgate-site-web-ci-${env.BUILD_NUMBER}"
        CI_DOC_CONTAINER = "angkorgate-site-doc-ci-${env.BUILD_NUMBER}"
        CI_WEB_BUILDER   = "angkorgate-site-web-builder:ci-${env.BUILD_NUMBER}"
        CI_DOC_BUILDER   = "angkorgate-site-doc-builder:ci-${env.BUILD_NUMBER}"
        CI_WEB_SMOKE     = "angkorgate-site-web:ci-${env.BUILD_NUMBER}"
        CI_DOC_SMOKE     = "angkorgate-site-doc:ci-${env.BUILD_NUMBER}"
        CI_BUILDX        = "angkorgate-site-builder-${env.BUILD_NUMBER}"
    }

    stages {
        stage('Prepare Metadata') {
            steps {
                script {
                    def shortSha = sh(script: 'git rev-parse --short=7 HEAD', returnStdout: true).trim()
                    def fullSha  = sh(script: 'git rev-parse HEAD', returnStdout: true).trim()
                    def rawBranch = (env.BRANCH_NAME ?: env.GIT_BRANCH ?: sh(
                        script: 'git rev-parse --abbrev-ref HEAD',
                        returnStdout: true
                    ).trim()).replaceFirst(/^origin\//, '')

                    def rawTag = (env.TAG_NAME ?: env.GIT_TAG ?: sh(
                        script: 'git describe --tags --exact-match HEAD 2>/dev/null || true',
                        returnStdout: true
                    ).trim())

                    def customTag = (params.IMAGE_TAG ?: '').trim()
                    if (customTag && !(customTag ==~ /^[A-Za-z0-9_.-]+$/)) {
                        error("Invalid IMAGE_TAG '${customTag}'. Allowed characters: [A-Za-z0-9_.-]")
                    }

                    def siteUrl = (params.SITE_URL ?: '').trim().replaceFirst(/\/+$/, '')
                    def docsUrl = (params.DOCS_URL ?: '').trim().replaceFirst(/\/+$/, '')
                    def urlPattern = /^https?:\/\/[A-Za-z0-9.-]+(:\d{1,5})?(\/[A-Za-z0-9._\/-]*)?$/

                    if (!siteUrl || !(siteUrl ==~ urlPattern)) {
                        error("Invalid SITE_URL '${params.SITE_URL}'. Must be a valid http(s):// URL without whitespace or special shell characters.")
                    }
                    if (!docsUrl || !(docsUrl ==~ urlPattern)) {
                        error("Invalid DOCS_URL '${params.DOCS_URL}'. Must be a valid http(s):// URL without whitespace or special shell characters.")
                    }

                    def tags = ["sha-${shortSha}"]

                    if (rawBranch == 'main') {
                        tags << 'latest'
                    }

                    def semverMatch = (rawTag =~ /^v(\d+)\.(\d+)\.(\d+)(-[A-Za-z0-9.-]+)?$/)
                    if (semverMatch.matches()) {
                        def major = semverMatch[0][1]
                        def minor = semverMatch[0][2]
                        def patch = semverMatch[0][3]
                        def pre   = semverMatch[0][4]
                        tags << "${major}.${minor}.${patch}${pre ?: ''}"
                        if (!pre) {
                            tags << "${major}.${minor}"
                            if (major != '0') {
                                tags << "${major}"
                            }
                            if (!tags.contains('latest')) {
                                tags << 'latest'
                            }
                        }
                    } else if (rawTag ==~ /^v[A-Za-z0-9_.-]+$/) {
                        tags << rawTag.substring(1)
                    }

                    if (customTag) {
                        tags << customTag
                    }

                    env.GIT_SHORT_SHA      = shortSha
                    env.GIT_FULL_SHA       = fullSha
                    env.GIT_REF_CLEAN      = rawTag ?: rawBranch
                    env.IMAGE_TAGS         = tags.unique().join(' ')
                    env.EFFECTIVE_SITE_URL = siteUrl
                    env.EFFECTIVE_DOCS_URL = docsUrl

                    echo "Commit: ${fullSha} (${env.GIT_REF_CLEAN})"
                    echo "Site URL: ${env.EFFECTIVE_SITE_URL} | Docs URL: ${env.EFFECTIVE_DOCS_URL}"
                    echo "Computed Docker tags: ${env.IMAGE_TAGS}"
                }
            }
        }

        stage('Test & Build (Docker)') {
            parallel {
                stage('Web (Builder, Lint & Typecheck)') {
                    steps {
                        sh '''
                            set -eu
                            docker build --target builder \
                              --build-arg "NEXT_PUBLIC_SITE_URL=${EFFECTIVE_SITE_URL}" \
                              --build-arg "NEXT_PUBLIC_DOCS_URL=${EFFECTIVE_DOCS_URL}" \
                              -t "$CI_WEB_BUILDER" \
                              ./web
                            docker run --rm "$CI_WEB_BUILDER" sh -c "pnpm lint && ./node_modules/.bin/tsc --noEmit"
                        '''
                    }
                }

                stage('Doc (M-Press Strict Build & Check)') {
                    steps {
                        sh '''
                            set -eu
                            docker build --target builder \
                              --build-arg "SHOWCASE_URL=${EFFECTIVE_SITE_URL}" \
                              --build-arg "DOCS_BASE_URL=${EFFECTIVE_DOCS_URL}" \
                              -t "$CI_DOC_BUILDER" \
                              ./doc
                        '''
                    }
                }
            }
        }

        stage('Build Production Images') {
            parallel {
                stage('Build Web Image') {
                    steps {
                        sh '''
                            set -eu
                            docker build \
                              --build-arg "NEXT_PUBLIC_SITE_URL=${EFFECTIVE_SITE_URL}" \
                              --build-arg "NEXT_PUBLIC_DOCS_URL=${EFFECTIVE_DOCS_URL}" \
                              --label "org.opencontainers.image.revision=${GIT_FULL_SHA}" \
                              --label "org.opencontainers.image.source=https://github.com/whospiko/angkorgate-site" \
                              -t "$CI_WEB_SMOKE" \
                              ./web
                        '''
                    }
                }

                stage('Build Doc Image') {
                    steps {
                        sh '''
                            set -eu
                            docker build \
                              --build-arg "SHOWCASE_URL=${EFFECTIVE_SITE_URL}" \
                              --build-arg "DOCS_BASE_URL=${EFFECTIVE_DOCS_URL}" \
                              --label "org.opencontainers.image.revision=${GIT_FULL_SHA}" \
                              --label "org.opencontainers.image.source=https://github.com/whospiko/angkorgate-site" \
                              -t "$CI_DOC_SMOKE" \
                              ./doc
                        '''
                    }
                }
            }
        }

        stage('Smoke Test (Isolated Bridge Network)') {
            when {
                expression { return params.RUN_SMOKE_TEST }
            }
            steps {
                sh '''
                    set -eu
                    docker network create "$CI_NET"

                    docker run -d \
                      --name "$CI_WEB_CONTAINER" \
                      --network "$CI_NET" \
                      "$CI_WEB_SMOKE"

                    docker run -d \
                      --name "$CI_DOC_CONTAINER" \
                      --network "$CI_NET" \
                      "$CI_DOC_SMOKE"

                    # Verify web (:3000/ & :3000/docs -> 200) and doc (:8080/healthz & :8080/ -> 200)
                    # inside the isolated bridge network with zero host port collisions
                    if ! docker run --rm --network "$CI_NET" \
                      -e WEB_HOST="$CI_WEB_CONTAINER" \
                      -e DOC_HOST="$CI_DOC_CONTAINER" \
                      node:24-alpine node -e '
                        (async () => {
                          const webBase = `http://${process.env.WEB_HOST}:3000`;
                          const docBase = `http://${process.env.DOC_HOST}:8080`;

                          let webReady = false;
                          for (let i = 0; i < 30; i++) {
                            try {
                              const r = await fetch(`${webBase}/`);
                              if (r.status === 200) { webReady = true; break; }
                            } catch {}
                            await new Promise((r) => setTimeout(r, 2000));
                          }
                          if (!webReady) {
                            console.error("Web / failed to return HTTP 200");
                            process.exit(1);
                          }

                          const docsRes = await fetch(`${webBase}/docs`);
                          if (docsRes.status !== 200) {
                            console.error("Web /docs status:", docsRes.status);
                            process.exit(1);
                          }

                          let docReady = false;
                          for (let i = 0; i < 20; i++) {
                            try {
                              const r = await fetch(`${docBase}/healthz`);
                              if (r.status === 200) { docReady = true; break; }
                            } catch {}
                            await new Promise((r) => setTimeout(r, 1000));
                          }
                          if (!docReady) {
                            console.error("Doc /healthz failed to return HTTP 200");
                            process.exit(1);
                          }

                          const docRootRes = await fetch(`${docBase}/`);
                          if (docRootRes.status !== 200) {
                            console.error("Doc / status:", docRootRes.status);
                            process.exit(1);
                          }

                          console.log("Smoke checks passed: web (:3000/ & :3000/docs -> 200), doc (:8080/healthz & :8080/ -> 200)");
                        })();
                      '; then
                        docker logs "$CI_WEB_CONTAINER" || true
                        docker logs "$CI_DOC_CONTAINER" || true
                        exit 1
                    fi
                '''
            }
        }

        stage('Push to GHCR') {
            when {
                expression { return params.PUSH_TO_GHCR }
            }
            steps {
                withCredentials([usernamePassword(
                    credentialsId: 'ghcr-credentials',
                    usernameVariable: 'GHCR_USER',
                    passwordVariable: 'GHCR_TOKEN'
                )]) {
                    withEnv(["IS_MULTI_ARCH=${params.MULTI_ARCH ? 'true' : 'false'}"]) {
                        sh '''
                            set -eu
                            printf '%s' "$GHCR_TOKEN" | docker login "$REGISTRY" -u "$GHCR_USER" --password-stdin

                            if [ "$IS_MULTI_ARCH" = "true" ]; then
                                docker buildx create --name "$CI_BUILDX" --driver docker-container --use
                                docker buildx inspect --bootstrap

                                WEB_TAG_ARGS=""
                                DOC_TAG_ARGS=""
                                for tag in $IMAGE_TAGS; do
                                    WEB_TAG_ARGS="$WEB_TAG_ARGS -t ${WEB_IMAGE}:${tag}"
                                    DOC_TAG_ARGS="$DOC_TAG_ARGS -t ${DOC_IMAGE}:${tag}"
                                done

                                # shellcheck disable=SC2086
                                docker buildx build \
                                  --platform linux/amd64,linux/arm64 \
                                  --build-arg "NEXT_PUBLIC_SITE_URL=${EFFECTIVE_SITE_URL}" \
                                  --build-arg "NEXT_PUBLIC_DOCS_URL=${EFFECTIVE_DOCS_URL}" \
                                  --label "org.opencontainers.image.revision=${GIT_FULL_SHA}" \
                                  --label "org.opencontainers.image.source=https://github.com/whospiko/angkorgate-site" \
                                  --push \
                                  $WEB_TAG_ARGS \
                                  ./web

                                # shellcheck disable=SC2086
                                docker buildx build \
                                  --platform linux/amd64,linux/arm64 \
                                  --build-arg "SHOWCASE_URL=${EFFECTIVE_SITE_URL}" \
                                  --build-arg "DOCS_BASE_URL=${EFFECTIVE_DOCS_URL}" \
                                  --label "org.opencontainers.image.revision=${GIT_FULL_SHA}" \
                                  --label "org.opencontainers.image.source=https://github.com/whospiko/angkorgate-site" \
                                  --push \
                                  $DOC_TAG_ARGS \
                                  ./doc
                            else
                                for tag in $IMAGE_TAGS; do
                                    docker tag "$CI_WEB_SMOKE" "${WEB_IMAGE}:${tag}"
                                    docker push "${WEB_IMAGE}:${tag}"

                                    docker tag "$CI_DOC_SMOKE" "${DOC_IMAGE}:${tag}"
                                    docker push "${DOC_IMAGE}:${tag}"
                                done
                            fi
                        '''
                    }
                }
            }
        }
    }

    post {
        always {
            sh '''
                set +e
                docker logout "$REGISTRY" >/dev/null 2>&1 || true
                docker rm -f "$CI_DOC_CONTAINER" "$CI_WEB_CONTAINER" >/dev/null 2>&1 || true
                docker network rm "$CI_NET" >/dev/null 2>&1 || true
                docker buildx rm "$CI_BUILDX" >/dev/null 2>&1 || true
                docker rmi -f "$CI_WEB_BUILDER" "$CI_DOC_BUILDER" "$CI_WEB_SMOKE" "$CI_DOC_SMOKE" >/dev/null 2>&1 || true
                for tag in ${IMAGE_TAGS:-}; do
                    docker rmi "${WEB_IMAGE}:${tag}" "${DOC_IMAGE}:${tag}" >/dev/null 2>&1 || true
                done
            '''
        }
    }
}
