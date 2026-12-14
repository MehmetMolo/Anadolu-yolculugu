const api = {
    async istek(url, secenekler = {}) {
        const ayar = {
            credentials: 'same-origin',
            headers: {
                'Content-Type': 'application/json',
                ...(secenekler.headers || {})
            },
            ...secenekler
        };

        const yanit = await fetch(url, ayar);

        if (yanit.status === 401 && !window.location.pathname.endsWith('index.html') && window.location.pathname !== '/') {
            window.location.href = '/index.html';
            throw new Error('Oturum süresi doldu, lütfen tekrar giriş yapın.');
        }

        if (!yanit.ok) {
            let mesaj = 'Bir hata oluştu.';
            try {
                const veri = await yanit.json();
                mesaj = veri.message || veri.error || mesaj;
            } catch (_) {
                const metin = await yanit.text();
                if (metin) mesaj = metin;
            }
            throw new Error(mesaj);
        }

        if (yanit.status === 204) return null;
        const icerikTipi = yanit.headers.get('content-type') || '';
        if (icerikTipi.includes('application/json')) {
            return yanit.json();
        }
        return null;
    },

    get(url) {
        return this.istek(url, { method: 'GET' });
    },

    post(url, govde = {}) {
        return this.istek(url, {
            method: 'POST',
            body: JSON.stringify(govde)
        });
    },

    put(url, govde = {}) {
        return this.istek(url, {
            method: 'PUT',
            body: JSON.stringify(govde)
        });
    }
};

window.api = api;
