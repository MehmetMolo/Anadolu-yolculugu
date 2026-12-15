# 1. Asama: Maven ile Bagimsiz JAR Derlemesi
FROM maven:3.9.9-eclipse-temurin-17 AS build
WORKDIR /build

COPY pom.xml .
RUN mvn -B dependency:go-offline

COPY src ./src
RUN mvn -B -DskipTests clean package

# 2. Asama: Hafif Java 17 Calisma Ortami (Bulut / Render / Railway Uyumlu)
FROM eclipse-temurin:17-jre
WORKDIR /app

COPY --from=build /build/target/*.jar /app/app.jar

ENV DB_MODE=h2
ENV JAVA_OPTS="-Xms128m -Xmx384m"

EXPOSE 8080

ENTRYPOINT ["sh", "-c", "java $JAVA_OPTS -jar /app/app.jar"]
