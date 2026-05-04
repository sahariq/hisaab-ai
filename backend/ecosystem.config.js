export default {
  apps: [
    {
      name: 'hisaabai-api',
      script: 'server.js',
      cwd: '/opt/hisaabai/backend',
      instances: 'max',          // cluster mode — one process per CPU
      exec_mode: 'cluster',
      watch: false,
      max_memory_restart: '512M',
      autorestart: true,
      restart_delay: 3000,
      max_restarts: 10,

      env: {
        NODE_ENV: 'development',
        PORT: 5000,
      },
      env_production: {
        NODE_ENV: 'production',
        PORT: 5000,
        LOG_LEVEL: 'info',
      },

      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
      error_file: '/var/log/hisaabai/pm2-error.log',
      out_file: '/var/log/hisaabai/pm2-out.log',
      merge_logs: true,

      // Graceful shutdown
      kill_timeout: 15000,
      wait_ready: true,
      listen_timeout: 10000,
    },
  ],
};
