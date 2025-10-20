

-----

# 🌐 Network Lab Virtual Environment

This project allows you to create, manage, and access virtual nodes using lightweight virtualization and Apache Guacamole for browser-based consoles. It is designed for students, developers, and IT enthusiasts to experiment with networking and virtual machines without needing local VNC clients.

-----

## ✨ Features

  * Dynamically create, start, stop, and wipe virtual nodes.
  * Automatic allocation of VNC ports and registration in Guacamole.
  * Access all nodes via a browser-based console.
  * Lightweight overlay images for faster node creation.
  * REST API for automated control.
  * User and permission management for secure access.

-----

## 📋 Requirements

  * **OS**: Ubuntu 20.04 or newer
  * **JavaScript Runtime**: Node.js 18 or newer
  * **Package Manager**: npm 9 or newer
  * **Virtualization**: QEMU
  * **Remote Desktop Gateway**: Apache Guacamole 1.5 or newer
  * **Database**: MySQL or MariaDB
  * **VM Images**: A base VM image `base.qcow2` and a bootable ISO `tinycore.iso`.

-----

## 🛠️ Installation and Setup

### 1\. Clone Repository

First, clone the project repository to your local machine.

```bash
git clone https://github.com/shakthe/networklab.git
cd networklab
```

### 2\. Backend Setup

Navigate to the backend directory and install the necessary npm packages.

```bash
cd backend
npm install
```

### 3\. Frontend Setup

Navigate to the frontend directory, install dependencies, and build the project.

```bash
cd ../frontend
npm install
npm run build
```

### 4\. Guacamole and Database Setup

1.  **Install Database**: Ensure MySQL or MariaDB is installed.
2.  **Log into MySQL**:
    ```bash
    sudo mysql -u root -p
    ```
3.  **Create Database and User**:
    ```sql
    CREATE DATABASE guacamole_db;
    CREATE USER 'guacamole_user'@'localhost' IDENTIFIED BY 'guacpassword';
    GRANT ALL PRIVILEGES ON guacamole_db.* TO 'guacamole_user'@'localhost';
    FLUSH PRIVILEGES;
    EXIT;
    ```
4.  **Import Guacamole Schema**:
    ```bash
    cd guacamole
    mysql -u guacamole_user -p guacamole_db < init.sql
    ```
5.  **Start Guacamole with Docker**:
    ```bash
    docker run --name guacamole -d -p 8080:8080 \
    --link guacd:guacd \
    -e MYSQL_HOSTNAME=host.docker.internal \
    -e MYSQL_DATABASE=guacamole_db \
    -e MYSQL_USER=guacamole_user \
    -e MYSQL_PASSWORD=guacpassword \
    guacamole/guacamole
    ```
    Access Guacamole at `http://localhost:8080/guacamole`. The default credentials are **username**: `guacadmin` and **password**: `guacadmin`.

### 5\. Place Base Images

Create an `images` directory in the backend folder and move your base VM images into it.

```bash
mkdir -p backend/images
mv path_to_your/base.qcow2 path_to_your/tinycore.iso backend/images/
```

-----

## 🚀 Running the Environment

### Start Backend Server

```bash
cd backend
node server.js
```

The backend should now be running at `http://localhost:5000`.

### Serve Frontend Application

```bash
npm install -g serve
cd frontend
serve -s build
```

Access the web interface at `http://localhost:3000`.

-----

## ⚙️ Node Management API

Here are the cURL commands to manage the virtual nodes.

**List All Nodes**

```bash
curl http://localhost:5000/nodes
```

**Create a New Node**

```bash
curl -X POST http://localhost:5000/nodes
```

**Start a Node**

```bash
curl -X POST http://localhost:5000/nodes/<NODE_ID>/run
```

**Stop a Node**

```bash
curl -X POST http://localhost:5000/nodes/<NODE_ID>/stop
```

**Wipe a Node**

```bash
curl -X POST http://localhost:5000/nodes/<NODE_ID>/wipe
```

**Get Console URL for a Node**

```bash
curl http://localhost:5000/nodes/<NODE_ID>
```

*Example Response:*

```json
{
  "id": 1,
  "vnc_port": 5901,
  "status": "running",
  "guacamole_url": "http://localhost:8080/guacamole/#/client/1"
}
```

-----

## 👤 User Management

The default Guacamole admin user is **guacadmin** with the password **guacadmin**. This user has full permissions to manage connections, users, and groups directly through the Guacamole web interface or via the backend API.

DISCLAIMER : 
INCASE IN THE FRONTEND THE OPEN CONSOLE OPTION IS NOT AVAILABLE - IT IS DUE TO GUACAMOLE LOGIN ISSUES. (Try "guacadmin"-username ; "hello"-password)
Please note that even after fixing this issue arises at times. 
