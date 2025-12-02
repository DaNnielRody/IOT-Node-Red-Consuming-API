FROM nodered/node-red:4.1.1-debian

RUN npm install --prefix /data --unsafe-perm node-red-dashboard
