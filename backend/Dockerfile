# ==========================================
# Stage 1: Build the JAR package
# ==========================================
FROM maven:3.9.5-eclipse-temurin-21-alpine AS builder
WORKDIR /build

# Copy Maven POM and Wrapper settings
COPY pom.xml ./
COPY .mvn/ ./.mvn/
COPY mvnw ./

# Prefetch dependencies to speed up future builds
RUN mvn dependency:go-offline -B

# Copy backend source code and build package
COPY src/ ./src/
RUN mvn clean package -DskipTests -B

# ==========================================
# Stage 2: Create lightweight execution container
# ==========================================
FROM eclipse-temurin:21-jre-alpine AS runner
WORKDIR /app

# Install curl for docker compose healthchecks
RUN apk add --no-cache curl

# Run as non-root user for production security
RUN addgroup -S spring && adduser -S spring -G spring
USER spring:spring

COPY --from=builder /build/target/*.jar app.jar

EXPOSE 8080

ENTRYPOINT ["java", "-jar", "app.jar"]
