import React, { useState, useEffect } from 'react';
import { Tag, Plus, Edit2, Trash2, X, Calendar, Award, Save } from 'lucide-react';
import { offerService } from '../services/offerService';
import type { Offer } from '../types';

interface OffersTabProps {
  triggerToast: (message: string, type?: 'success' | 'info') => void;
}

const OffersTab: React.FC<OffersTabProps> = ({ triggerToast }) => {
  const [offers, setOffers] = useState<Offer[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingOffer, setEditingOffer] = useState<Offer | null>(null);

  // Form State
  const [formData, setFormData] = useState({
    offer_name: '',
    from_date: '',
    to_date: '',
    discount_percentage: '',
    is_merit_based: false,
    status: 'Active',
    merit_brackets: [] as { from_mark: string, to_mark: string, percentage: string }[]
  });
  const [submitting, setSubmitting] = useState(false);

  const fetchOffers = async () => {
    setLoading(true);
    try {
      const data = await offerService.getOffers();
      setOffers(data);
    } catch (err: any) {
      triggerToast(err.message, 'info'); 
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOffers();
  }, []);

  const handleOpenModal = (offer?: Offer) => {
    if (offer) {
      setEditingOffer(offer);
      setFormData({
        offer_name: offer.offer_name,
        from_date: offer.from_date,
        to_date: offer.to_date,
        discount_percentage: offer.discount_percentage ? offer.discount_percentage.toString() : '',
        status: offer.status || 'Active',
        is_merit_based: offer.is_merit_based,
        merit_brackets: offer.merit_brackets ? offer.merit_brackets.map(b => ({
          from_mark: b.from_mark.toString(),
          to_mark: b.to_mark.toString(),
          percentage: b.percentage.toString()
        })) : []
      });
    } else {
      setEditingOffer(null);
      setFormData({ 
        offer_name: '', 
        from_date: '', 
        to_date: '', 
        discount_percentage: '',
        status: 'Active',
        is_merit_based: false,
        merit_brackets: []
      });
    }
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingOffer(null);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type } = e.target;
    if (type === 'radio') {
      setFormData(prev => ({ ...prev, [name]: value === 'true' }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }
  };

  const addBracket = () => {
    setFormData(prev => ({
      ...prev,
      merit_brackets: [...prev.merit_brackets, { from_mark: '', to_mark: '', percentage: '' }]
    }));
  };

  const updateBracket = (index: number, field: string, value: string) => {
    const updated = [...formData.merit_brackets];
    updated[index] = { ...updated[index], [field]: value };
    setFormData(prev => ({ ...prev, merit_brackets: updated }));
  };

  const removeBracket = (index: number) => {
    const updated = [...formData.merit_brackets];
    updated.splice(index, 1);
    setFormData(prev => ({ ...prev, merit_brackets: updated }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    
    // Prepare payload
    const payload: any = { ...formData };
    if (payload.is_merit_based) {
      payload.discount_percentage = null; // Clear flat discount
    } else {
      payload.merit_brackets = []; // Clear brackets
    }

    try {
      if (editingOffer) {
        await offerService.updateOffer(editingOffer.id, payload);
        triggerToast('Offer updated successfully', 'success');
      } else {
        await offerService.createOffer(payload);
        triggerToast('Offer created successfully', 'success');
      }
      handleCloseModal();
      fetchOffers();
    } catch (err: any) {
      triggerToast(err.message, 'info');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: number | string) => {
    if (!window.confirm('Are you sure you want to delete this offer?')) return;
    try {
      await offerService.deleteOffer(id);
      triggerToast('Offer deleted successfully', 'success');
      fetchOffers();
    } catch (err: any) {
      triggerToast(err.message, 'info');
    }
  };

  const isOfferActive = (toDate: string) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const end = new Date(toDate);
    end.setHours(0, 0, 0, 0);
    return end >= today;
  };

  if (loading && offers.length === 0) {
    return (
      <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '60vh' }}>
        <div className="pulse-indicator" style={{ width: '48px', height: '48px', borderRadius: '50%', border: '3px solid rgba(56, 189, 248, 0.1)', borderTopColor: 'var(--primary)', animation: 'spin 1s linear infinite' }}></div>
        <p style={{ marginTop: '16px', color: 'var(--text-muted)' }}>Loading offers...</p>
      </div>
    );
  }

  return (
    <div className="fade-in" style={{ paddingBottom: '40px' }}>
      
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '32px' }}>
        <div>
          <h2 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Tag className="text-primary" />
            Special Offers
          </h2>
          <p className="page-subtitle">Create and manage discount offers for student enrollments.</p>
        </div>
        <button className="btn-primary" onClick={() => handleOpenModal()}>
          <Plus size={16} /> Create Offer
        </button>
      </div>

      {offers.length === 0 ? (
        <div className="glass-panel" style={{ padding: '60px 20px', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <Tag size={48} style={{ color: 'var(--text-muted)', opacity: 0.3, marginBottom: '16px' }} />
          <h3 style={{ fontSize: '18px', color: 'var(--text-primary)', marginBottom: '8px' }}>No Offers Available</h3>
          <p style={{ color: 'var(--text-secondary)', maxWidth: '400px', margin: '0 auto 24px', fontSize: '14px' }}>
            You haven't created any promotional offers yet.
          </p>
          <button className="btn-primary" onClick={() => handleOpenModal()}>
            <Plus size={16} /> Create First Offer
          </button>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '24px' }}>
          {offers.map(offer => {
            const active = isOfferActive(offer.to_date);
            return (
              <div key={offer.id} className="glass-panel" style={{ padding: '24px', position: 'relative', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
                
                {/* Status Indicator */}
                <div style={{ position: 'absolute', top: 0, right: 0, padding: '6px 12px', background: 'rgba(255,255,255,0.05)', borderBottomLeftRadius: '10px', fontSize: '11px', fontWeight: '700', letterSpacing: '0.5px', textTransform: 'uppercase', color: offer.status === 'Inactive' ? 'var(--text-muted)' : (active ? 'var(--success)' : 'var(--danger)'), borderBottom: '1px solid rgba(255,255,255,0.05)', borderLeft: '1px solid rgba(255,255,255,0.05)' }}>
                  {offer.status === 'Inactive' ? 'Inactive' : (active ? 'Active' : 'Expired')}
                </div>

                {/* Title & Discount */}
                <div style={{ marginBottom: '20px', paddingRight: '70px', opacity: offer.status === 'Inactive' ? 0.5 : 1 }}>
                  <h3 style={{ fontSize: '18px', fontWeight: '700', color: 'var(--text-primary)', marginBottom: '4px' }}>
                    {offer.offer_name}
                  </h3>
                  
                  {offer.is_merit_based ? (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <Award size={18} style={{ color: 'var(--accent-purple)' }} />
                      <span style={{ fontSize: '16px', fontWeight: '700', color: 'var(--accent-purple)' }}>Merit Based Offer</span>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <span style={{ fontSize: '24px', fontWeight: '800', color: 'var(--accent-cyan)' }}>{offer.discount_percentage}%</span>
                      <span style={{ fontSize: '12px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '1px' }}>OFF</span>
                    </div>
                  )}
                </div>

                {/* Dates */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '24px', color: 'var(--text-secondary)', fontSize: '13px', opacity: offer.status === 'Inactive' ? 0.5 : 1 }}>
                  <Calendar size={14} style={{ color: 'var(--primary)' }} />
                  <span>{new Date(offer.from_date).toLocaleDateString()} - {new Date(offer.to_date).toLocaleDateString()}</span>
                </div>

                {/* Actions */}
                <div style={{ marginTop: 'auto', display: 'flex', gap: '10px', paddingTop: '16px', borderTop: '1px solid var(--border-glass)' }}>
                  <button className="btn-secondary" style={{ flex: 1, padding: '8px', fontSize: '13px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }} onClick={() => handleOpenModal(offer)}>
                    <Edit2 size={14} /> Edit
                  </button>
                  <button className="btn-secondary" style={{ flex: 1, padding: '8px', fontSize: '13px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', color: '#ef4444', borderColor: 'rgba(239, 68, 68, 0.2)' }} onClick={() => handleDelete(offer.id)}>
                    <Trash2 size={14} /> Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Glassmorphism Modal */}
      {isModalOpen && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '20px' }}>
          <div className="glass-panel fade-in" style={{ width: '100%', maxWidth: '650px', padding: '0', overflow: 'hidden', maxHeight: '90vh', display: 'flex', flexDirection: 'column' }}>
            
            <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--border-glass)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontSize: '18px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Tag size={18} className="text-primary" />
                {editingOffer ? 'Edit Offer' : 'Create New Offer'}
              </h3>
              <button onClick={handleCloseModal} style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} style={{ padding: '24px', overflowY: 'auto' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                
                <div className="form-group" style={{ margin: 0 }}>
                  <label>Offer Name <span style={{color: 'red'}}>*</span></label>
                  <input type="text" className="glass-input" name="offer_name" required value={formData.offer_name} onChange={handleChange} placeholder="e.g. Diwali Special" />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '16px' }}>
                  <div className="form-group" style={{ margin: 0 }}>
                    <label>From Date <span style={{color: 'red'}}>*</span></label>
                    <input type="date" className="glass-input" name="from_date" required value={formData.from_date} onChange={handleChange} />
                  </div>
                  <div className="form-group" style={{ margin: 0 }}>
                    <label>To Date <span style={{color: 'red'}}>*</span></label>
                    <input type="date" className="glass-input" name="to_date" required value={formData.to_date} onChange={handleChange} />
                  </div>
                  <div className="form-group" style={{ margin: 0 }}>
                    <label>Status <span style={{color: 'red'}}>*</span></label>
                    <select className="glass-input" name="status" value={formData.status} onChange={handleChange as any} required>
                      <option value="Active">Active</option>
                      <option value="Inactive">Inactive</option>
                    </select>
                  </div>
                </div>

                {/* Merit Toggle */}
                <div className="form-group" style={{ margin: '8px 0' }}>
                  <label>Merit Based Offer?</label>
                  <div style={{ display: 'flex', gap: '16px', marginTop: '8px' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
                      <input 
                        type="radio" 
                        name="is_merit_based" 
                        value="true" 
                        checked={formData.is_merit_based === true} 
                        onChange={handleChange} 
                      />
                      <span>Yes</span>
                    </label>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
                      <input 
                        type="radio" 
                        name="is_merit_based" 
                        value="false" 
                        checked={formData.is_merit_based === false} 
                        onChange={handleChange} 
                      />
                      <span>No</span>
                    </label>
                  </div>
                </div>

                {formData.is_merit_based ? (
                  <div style={{ padding: '16px', background: 'var(--bg-card)', borderRadius: '12px', border: '1px solid var(--border-glass)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                      <label style={{ margin: 0, fontWeight: 600, color: 'var(--text-primary)' }}>Merit Mark Brackets <span style={{color: 'red'}}>*</span></label>
                      <button type="button" onClick={addBracket} style={{ background: 'transparent', border: 'none', color: 'var(--primary)', cursor: 'pointer', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '4px', fontWeight: 600 }}>
                        <Plus size={14} /> Add Bracket
                      </button>
                    </div>

                    {formData.merit_brackets.length === 0 ? (
                      <div style={{ textAlign: 'center', padding: '20px', color: 'var(--text-muted)', fontSize: '13px' }}>
                        No brackets added. Click "Add Bracket" to configure marks and discounts.
                      </div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        {formData.merit_brackets.map((bracket, index) => (
                          <div key={index} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr auto', gap: '12px', alignItems: 'center', background: 'var(--bg-card-hover)', border: '1px solid var(--border-glass)', padding: '12px', borderRadius: '8px' }}>
                            <div style={{ minWidth: 0 }}>
                              <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px' }}>From Mark</div>
                              <input type="number" required className="glass-input" placeholder="e.g. 400" value={bracket.from_mark} onChange={(e) => updateBracket(index, 'from_mark', e.target.value)} style={{ padding: '8px', width: '100%', minWidth: 0 }} />
                            </div>
                            <div style={{ minWidth: 0 }}>
                              <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px' }}>To Mark</div>
                              <input type="number" required className="glass-input" placeholder="e.g. 500" value={bracket.to_mark} onChange={(e) => updateBracket(index, 'to_mark', e.target.value)} style={{ padding: '8px', width: '100%', minWidth: 0 }} />
                            </div>
                            <div style={{ minWidth: 0 }}>
                              <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px' }}>% Offer</div>
                              <input type="number" required className="glass-input" placeholder="e.g. 30" value={bracket.percentage} onChange={(e) => updateBracket(index, 'percentage', e.target.value)} style={{ padding: '8px', width: '100%', minWidth: 0 }} />
                            </div>
                            <button type="button" onClick={() => removeBracket(index)} style={{ background: 'transparent', border: 'none', color: 'var(--danger)', cursor: 'pointer', padding: '4px', alignSelf: 'flex-end', marginBottom: '4px' }}>
                              <Trash2 size={16} />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="form-group" style={{ margin: 0 }}>
                    <label>Discount Percentage (%) <span style={{color: 'red'}}>*</span></label>
                    <input type="number" className="glass-input" name="discount_percentage" required min="0" max="100" step="0.01" value={formData.discount_percentage} onChange={handleChange} placeholder="e.g. 15" />
                  </div>
                )}

              </div>

              <div style={{ display: 'flex', gap: '12px', marginTop: '32px', justifyContent: 'flex-end', borderTop: '1px solid var(--border-glass)', paddingTop: '20px' }}>
                <button type="button" className="btn-secondary" onClick={handleCloseModal}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary" disabled={submitting || (formData.is_merit_based && formData.merit_brackets.length === 0)}>
                  {submitting ? (
                    <div className="pulse-indicator" style={{ width: '16px', height: '16px', borderRadius: '50%', border: '2px solid rgba(255, 255, 255, 0.3)', borderTopColor: '#fff', animation: 'spin 1s linear infinite' }}></div>
                  ) : <Save size={16} />}
                  {editingOffer ? 'Save Offer Changes' : 'Create Offer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default OffersTab;
