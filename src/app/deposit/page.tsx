const checkPaymentStatus = async (transactionId: string) => {
  try {
    const res = await fetch('/api/deposit/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ transactionId }),
    });
    
    const data = await res.json();
    
    if (data.success) {
      if (pollingRef.current) clearInterval(pollingRef.current);
      setVerifying(false);
      setIsSuccess(true);
      setMessage('Deposit successful! Your balance has been updated.');
    } else if (data.status) {
      // 🚨 SHOW THE RAW PESAJET STATUS ON SCREEN
      setMessage(`Waiting for PesaJet... (Status: ${data.status})`);
    } else if (data.error) {
      setMessage(`Error: ${data.error}`);
    }
  } catch (err) {
    console.error("Error checking status:", err);
  }
};
