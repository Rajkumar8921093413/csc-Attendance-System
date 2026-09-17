export const calculateCustomGST = (amount: number | string) => {
  const val = Math.round(Number(amount) || 0);
  if (val <= 0) return { baseFee: 0, cgst: 0, sgst: 0 };
  
  let baseFee = Math.round(val * 100 / 118);
  if (baseFee % 2 !== 0) {
    baseFee += 1;
  }
  
  const totalGst = val - baseFee;
  const cgst = totalGst / 2;
  const sgst = totalGst / 2;
  
  return { baseFee, cgst, sgst };
};
