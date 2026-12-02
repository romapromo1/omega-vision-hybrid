FROM node:22-alpine
WORKDIR /app

COPY server.mjs ./

ENV PORT=3001
ENV DATA_DIR=/data

EXPOSE 3001
CMD ["node", "server.mjs"]
