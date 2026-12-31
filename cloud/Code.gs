// ComputingSG World • opaque, revisioned passport storage. No Drive or email scopes.
function reply_(result) {
  return ContentService.createTextOutput(JSON.stringify(result)).setMimeType(ContentService.MimeType.JSON);
}
function doGet() {
  return reply_({service:'ComputingSG World Sync',version:1});
}
function doPost(e) {
  try {
    if (!e.postData || e.postData.contents.length > 8500) return reply_({error:'size'});
    const q = JSON.parse(e.postData.contents);
    if (q.v !== 1 || typeof q.token !== 'string' || !/^[a-f0-9]{64}$/.test(q.token)) return reply_({error:'invalid'});
    const key = 'p:' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, q.token));
    const db = PropertiesService.getScriptProperties();
    if (q.op === 'read') return reply_(JSON.parse(db.getProperty(key) || '{"rev":0}'));
    if (!['create','save','remove'].includes(q.op) || !Number.isSafeInteger(q.rev) || q.rev < 0 ||
        (q.op === 'create') !== (q.rev === 0)) return reply_({error:'invalid'});
    if (q.op !== 'remove' && (typeof q.box !== 'string' || !/^[A-Za-z0-9+/]{64,8000}={0,2}$/.test(q.box))) return reply_({error:'size'});
    const lock = LockService.getScriptLock();
    if (!lock.tryLock(3500)) return reply_({error:'busy'});
    try {
      const row = JSON.parse(db.getProperty(key) || '{"rev":0}');
      if (q.rev !== row.rev) return reply_({error:'conflict'});
      if (q.op === 'remove') {
        db.deleteProperty(key);
        return reply_({removed:true});
      }
      if (q.op === 'create') {
        const cache = CacheService.getScriptCache();
        const slot = 'joins:' + Math.floor(Date.now()/60000);
        const count = Number(cache.get(slot) || 0);
        if (count >= 90) return reply_({error:'busy'});
        cache.put(slot,String(count+1),120);
      }
      const rev = q.rev+1;
      db.setProperty(key,JSON.stringify({rev:rev,box:q.box}));
      return reply_({rev:rev});
    } finally {
      lock.releaseLock();
    }
  } catch (err) {
    return reply_({error:'unavailable'});
  }
}
