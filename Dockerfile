# Build context: the folder that contains convertly-backend/ and convertly-frontend/.

# 1) Frontend. The build reads tools.json from the backend project and writes into its static/ folder.
FROM node:22-alpine AS web
WORKDIR /build/convertly-frontend
COPY convertly-frontend/package.json convertly-frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY convertly-backend/src/main/resources/tools.json /build/convertly-backend/src/main/resources/tools.json
COPY convertly-frontend/ ./
ARG VITE_CONTACT_EMAIL=
ENV VITE_CONTACT_EMAIL=${VITE_CONTACT_EMAIL}
RUN npm run test:unit && npm run build

# 2) Backend jar with the frontend build on the classpath.
FROM maven:3.9-eclipse-temurin-17 AS jar
WORKDIR /build
COPY convertly-backend/pom.xml ./
RUN mvn -B -q dependency:go-offline
COPY convertly-backend/src ./src
COPY --from=web /build/convertly-backend/src/main/resources/static ./src/main/resources/static
RUN mvn -B -q -DskipTests package

# 3) Runtime: slim JRE, non-root.
FROM eclipse-temurin:17-jre-alpine
RUN addgroup -S app && adduser -S app -G app
WORKDIR /app
COPY --from=jar /build/target/convertly.jar app.jar
USER app
ENV JAVA_OPTS="-XX:MaxRAMPercentage=70 -XX:+UseSerialGC -Xss512k -XX:+ExitOnOutOfMemoryError"
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s --start-period=40s --retries=3 \
  CMD wget -qO- http://localhost:8080/actuator/health | grep -q '"UP"' || exit 1
ENTRYPOINT ["sh", "-c", "exec java $JAVA_OPTS -jar /app/app.jar"]
