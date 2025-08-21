# Use Red Hat nginx to serve static files
FROM registry.redhat.io/rhel9/nginx-126@sha256:5076ba96a48cf373927c7f1228d39ed6d24d21388e93c767f5ea6296a234b8d3

# Switch to root user to clean up default files and copy our app
USER root

# Remove default nginx static assets
RUN rm -rf /usr/share/nginx/html/*

# Copy built application from dist folder
COPY dist/ /usr/share/nginx/html/

# Copy custom nginx configuration
COPY nginx.conf /etc/nginx/nginx.conf

# Fix permissions for the non-root user
RUN chown -R 1001:0 /usr/share/nginx/html && \
    chmod -R g+rwX /usr/share/nginx/html

# Switch back to non-root user for security
USER 1001

# Expose port 8090
EXPOSE 8090

# Start nginx
CMD ["nginx", "-g", "daemon off;"]
