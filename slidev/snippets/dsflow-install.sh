# Clone the repository
git clone [dsflow-repo-url]
cd dscore-dsflow

# Build the plugin
make build

# Verify installation
./run-with-local-plugins.sh dsflow --help
