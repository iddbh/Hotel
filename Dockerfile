FROM eclipse-temurin:17-jre-alpine

WORKDIR /app

COPY target/*.jar app.jar

RUN addgroup --system javauser && adduser --system --no-create-home --ingroup javauser javauser
USER javauser

EXPOSE 8080

ENTRYPOINT ["java", "-Xmx512m", "-XX:+HeapDumpOnOutOfMemoryError", "-jar", "/app/app.jar"]
