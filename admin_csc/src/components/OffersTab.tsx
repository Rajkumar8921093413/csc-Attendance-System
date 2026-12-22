import React, { useState, useEffect } from 'react';
import App3DIcon from './App3DIcon';
import { offerService } from '../services/offerService';
import type { Offer, User } from '../types';
import OfferModal from './OfferModal';
import ConfirmDialog from './ConfirmDialog';
import { useInfiniteScroll } from '../hooks/useInfiniteScroll';

interface OffersTabProps {
  triggerToast: (message: string, type?: 'success' | 'info') => void;
  currentUser: User | null;
}

const OffersTab: React.FC<OffersTabProps> = ({ triggerToast, currentUser }) => {
  const [offers, setOffers] = useState<Offer[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingOffer, setEditingOffer] = useState<Offer | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [deleteOfferId, setDeleteOfferId] = useState<number | string | null>(null);
  const [isDeletingOffer, setIsDeletingOffer] = useState(false);

  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);

  const checkPermission = (moduleName: string, action: 'view' | 'add' | 'edit' | 'delete') => {
    if (currentUser?.role === 'Super Admin') return true;
    if (!currentUser?.permissions) return false;
    const perm = currentUser.permissions.find((p: any) => p.module_name === moduleName);
    return perm?.[`can_${action}`] === 1 || perm?.[`can_${action}`] === true;
  };

  const fetchOffers = async (pageToLoad: number = 1, isNew: boolean = true) => {
    if (isNew) setLoading(true);
    else setLoadingMore(true);
    try {
      const res = await offerService.getOffers(pageToLoad, searchQuery);
      setOffers(prev => {
        if (isNew) return res.data;
        const existingIds = new Set(prev.map(x => x.id));
        return [...prev, ...res.data.filter((x: Offer) => !existingIds.has(x.id))];
      });
      setHasMore(res.current_page < res.last_page);
      setPage(res.current_page);
    } catch (err: any) {
      triggerToast(err.message, 'info'); 
    } finally {
      if (isNew) setLoading(false);
      else setLoadingMore(false);
    }
  };

  const observerTarget = useInfiniteScroll<HTMLDivElement>({
    hasMore,
    isLoading: loading || loadingMore,
    onLoadMore: () => fetchOffers(page + 1, false),
  });

  useEffect(() => {
    fetchOffers(1, true);
  }, []);

  const handleOpenModal = (offer?: Offer) => {
    setEditingOffer(offer || null);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingOffer(null);
  };

  const handleOfferSuccess = () => {
    fetchOffers(1, true);
  };

  const handleDelete = (id: number | string) => {
    setDeleteOfferId(id);
  };

  const confirmDeleteOffer = async () => {
    if (deleteOfferId === null) return;
    setIsDeletingOffer(true);
    try {
      await offerService.deleteOffer(deleteOfferId);
      triggerToast('Offer deleted successfully', 'success');
      setDeleteOfferId(null);
      fetchOffers(1, true);
    } catch (err: any) {
      triggerToast(err.message, 'info');
    } finally {
      setIsDeletingOffer(false);
    }
  };

  const isOfferActive = (toDate: string) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const end = new Date(toDate);
    end.setHours(0, 0, 0, 0);
    return end >= today;
  };

  const filteredOffers = offers.filter(offer => 
    offer.offer_name.toLowerCase().includes(searchQuery.toLowerCase())
  );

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
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '32px', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <span className="royal-icon-badge royal-icon-badge-md" style={{ background: 'var(--primary-muted)' }}>
              <App3DIcon name="discount" size={28} />
            </span>
            <span>Special Offers</span>
          </h1>
          <p className="page-subtitle">Configure seasonal discounts and merit-based fee structures.</p>
        </div>
        <div style={{ display: 'flex', gap: '16px', alignItems: 'center', flexWrap: 'wrap' }}>
          <div className="search-bar" style={{ margin: 0, minWidth: '260px', backgroundColor: 'var(--bg-input)', borderRadius: '12px', border: '1px solid var(--border-glass)', display: 'flex', alignItems: 'center', padding: '0 16px', height: '44px' }}>
            <App3DIcon name="search" size={18} />
            <input 
              type="text" 
              placeholder="Search offers..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{ background: 'transparent', border: 'none', color: 'var(--text-primary)', width: '100%', padding: '0 12px', outline: 'none' }}
            />
          </div>
          {checkPermission('offers', 'add') && (
            <button className="tab-button active" onClick={() => handleOpenModal()} style={{ display: 'flex', alignItems: 'center', gap: '6px', height: '44px' }}>
              <App3DIcon name="plus" size={16} /> Create Offer
            </button>
          )}
        </div>
      </div>

      {offers.length === 0 ? (
        <div className="glass-panel" style={{ padding: '60px 20px', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <App3DIcon name="discount" size={50} style={{ margin: '0 auto 16px auto' }} />
          <h3 className="text-lg" style={{ marginBottom: '8px' }}>No Offers Created</h3>
          <p style={{ color: 'var(--text-muted)', marginBottom: '24px' }}>Create your first seasonal or merit-based discount offer.</p>
          {checkPermission('offers', 'add') && (
            <button className="tab-button" onClick={() => handleOpenModal()} style={{ background: 'rgba(168, 85, 247, 0.1)', color: 'var(--accent-purple)' }}>
              <App3DIcon name="plus" size={16} /> Create First Offer
            </button>
          )}
        </div>
      ) : filteredOffers.length === 0 ? (
        <div className="glass-panel" style={{ padding: '60px 20px', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <App3DIcon name="search" size={48} style={{ marginBottom: '16px' }} />
          <h3 style={{ fontSize: '18px', color: 'var(--text-primary)', marginBottom: '8px' }}>No Results Found</h3>
          <p style={{ color: 'var(--text-secondary)', maxWidth: '400px', margin: '0 auto 24px', fontSize: '14px' }}>
            No offers match your search query "{searchQuery}".
          </p>
          <button className="btn-secondary" onClick={() => setSearchQuery('')}>
            Clear Search
          </button>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 290px), 1fr))', gap: '24px' }}>
          {filteredOffers.map(offer => {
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
                      <App3DIcon name="trophy" size={20} />
                      <span style={{ fontSize: '16px', fontWeight: '700', color: 'var(--accent-purple)' }}>Merit Based Offer</span>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <span style={{ fontSize: '24px', fontWeight: '800', color: 'var(--accent-cyan)' }}>{offer.discount_percentage}%</span>
                      <span style={{ fontSize: '12px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '1px' }}>OFF</span>
                    </div>
                  )}
                </div>

                {/* Actions (Top Right alternative or keep at bottom) */}
                <div style={{ position: 'absolute', bottom: '16px', right: '24px', display: 'flex', gap: '8px' }}>
                  {checkPermission('offers', 'edit') && (
                    <button onClick={() => handleOpenModal(offer)} style={{ background: 'var(--bg-card)', border: '1px solid var(--border-glass)', borderRadius: '6px', color: 'var(--text-muted)', cursor: 'pointer', padding: '6px', display: 'flex' }}>
                      <App3DIcon name="edit" size={15} />
                    </button>
                  )}
                  {checkPermission('offers', 'delete') && (
                    <button onClick={() => handleDelete(offer.id)} style={{ background: 'var(--bg-card)', border: '1px solid var(--border-glass)', borderRadius: '6px', color: 'var(--accent-pink)', cursor: 'pointer', padding: '6px', display: 'flex' }}>
                      <App3DIcon name="trash" size={15} />
                    </button>
                  )}
                </div>

                {/* Dates */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '24px', color: 'var(--text-secondary)', fontSize: '13px', opacity: offer.status === 'Inactive' ? 0.5 : 1 }}>
                  <App3DIcon name="calendar" size={16} />
                  <span>{new Date(offer.from_date).toLocaleDateString()} - {new Date(offer.to_date).toLocaleDateString()}</span>
                </div>
                <div style={{ marginTop: 'auto', display: 'flex', gap: '10px', paddingTop: '16px', borderTop: '1px solid var(--border-glass)' }}>
                  <button className="btn-secondary" style={{ flex: 1, padding: '8px', fontSize: '13px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }} onClick={() => handleOpenModal(offer)}>
                    <App3DIcon name="edit" size={15} /> Edit
                  </button>
                  <button className="btn-secondary" style={{ flex: 1, padding: '8px', fontSize: '13px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', color: '#ef4444', borderColor: 'rgba(239, 68, 68, 0.2)' }} onClick={() => handleDelete(offer.id)}>
                    <App3DIcon name="trash" size={15} /> Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Infinite Scroll Sentinel */}
      {hasMore && (
        <div ref={observerTarget} style={{ textAlign: 'center', marginTop: '24px', padding: '16px', color: 'var(--text-muted)' }}>
          {loadingMore ? (
            <>
              <div className="loader" style={{ margin: '0 auto 8px' }}></div>
              <span style={{ fontSize: '13px' }}>Loading more offers...</span>
            </>
          ) : (
            <span style={{ fontSize: '12px' }}>Scroll for more offers...</span>
          )}
        </div>
      )}

      <OfferModal 
        show={isModalOpen}
        editingOffer={editingOffer}
        onClose={handleCloseModal}
        onSuccess={handleOfferSuccess}
        triggerToast={triggerToast}
      />

      <ConfirmDialog
        isOpen={deleteOfferId !== null}
        title="Delete Offer"
        message="Are you sure you want to delete this offer? Students already enrolled will keep existing discounts."
        confirmLabel="Delete Offer"
        variant="danger"
        isLoading={isDeletingOffer}
        onConfirm={confirmDeleteOffer}
        onCancel={() => {
          if (!isDeletingOffer) setDeleteOfferId(null);
        }}
      />

    </div>
  );
};

export default OffersTab;
