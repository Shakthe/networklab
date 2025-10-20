import axios from 'axios';

const BASE_URL = 'http://localhost:5000';

export const fetchNodes = () => axios.get(`${BASE_URL}/nodes`);
export const createNode = () => axios.post(`${BASE_URL}/nodes`);
export const runNode = (id) => axios.post(`${BASE_URL}/nodes/${id}/run`);
export const stopNode = (id) => axios.post(`${BASE_URL}/nodes/${id}/stop`);
export const wipeNode = (id) => axios.post(`${BASE_URL}/nodes/${id}/wipe`);
