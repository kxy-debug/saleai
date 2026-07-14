module.exports = {
  apps: [
    {
      name: "haojisong-sales-api",
      cwd: "/opt/haojisong-sales/current/apps/backend",
      script: "dist/main.js",
      instances: 1,
      exec_mode: "fork",
      env: {
        NODE_ENV: "production"
      },
      max_memory_restart: "512M",
      error_file: "/opt/haojisong-sales/logs/api-error.log",
      out_file: "/opt/haojisong-sales/logs/api-out.log",
      time: true
    }
  ]
};
