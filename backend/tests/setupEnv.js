// Test defaults; CI and docker-compose override these via real environment variables.
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET ||= 'test-secret-do-not-use-in-production';
process.env.LOG_LEVEL ||= 'error';
