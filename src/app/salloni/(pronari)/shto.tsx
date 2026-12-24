import { Redirect } from 'expo-router';

// Vendi i butonit "+" në shirit. Butoni hap vetë /salloni/manual; kjo faqe duhet vetëm që skeda të ekzistojë.
export default function Shto() { return <Redirect href="/salloni/permbledhje" />; }
