FROM node:18-bullseye

# Install Python, pip, and ffmpeg (required by Whisper)
RUN apt-get update && apt-get install -y \
    python3 \
    python3-pip \
    ffmpeg \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Install Node dependencies
COPY package*.json ./
RUN npm install

# Install Python dependencies globally in the container
# This bypasses the Windows ARM64 compilation issues because Linux wheels exist
RUN pip3 install --no-cache-dir youtube-transcript-api yt-dlp openai-whisper

# Copy the rest of the backend code
COPY . .

EXPOSE 3001

CMD ["node", "server.js"]
