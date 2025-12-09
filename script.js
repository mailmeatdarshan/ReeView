document.addEventListener('DOMContentLoaded', () => {
    const reviewForm = document.getElementById('reviewForm');
    const reviewsContainer = document.getElementById('reviewsContainer');
    const reviewCountBadge = document.getElementById('reviewCount');

    // Load existing reviews
    loadReviews();

    // Form Submission
    reviewForm.addEventListener('submit', (e) => {
        e.preventDefault();

        const username = document.getElementById('username').value.trim();
        const comment = document.getElementById('comment').value.trim();
        const ratingInput = document.querySelector('input[name="rating"]:checked');

        if (!username || !comment || !ratingInput) {
            alert('Please fill in all fields');
            return;
        }

        const rating = ratingInput.value;
        const timestamp = new Date().toISOString();

        const newReview = {
            id: Date.now(),
            username,
            comment,
            rating,
            timestamp,
            upvotes: 0,
            downvotes: 0
        };

        saveReview(newReview);
        renderReview(newReview, true);
        updateReviewCount();
        reviewForm.reset();
    });

    function saveReview(review) {
        const reviews = getReviews();
        reviews.unshift(review); 
        localStorage.setItem('reviews', JSON.stringify(reviews));
    }

    function updateReview(updatedReview) {
        const reviews = getReviews();
        const index = reviews.findIndex(r => r.id === updatedReview.id);
        if (index !== -1) {
            reviews[index] = updatedReview;
            localStorage.setItem('reviews', JSON.stringify(reviews));
        }
    }

    function getReviews() {
        const reviews = localStorage.getItem('reviews');
        return reviews ? JSON.parse(reviews) : [];
    }

    function getUserVotes() {
        const votes = localStorage.getItem('user_votes');
        return votes ? JSON.parse(votes) : {};
    }

    function saveUserVote(reviewId, type) {
        const votes = getUserVotes();
        if (type === null) {
            delete votes[reviewId];
        } else {
            votes[reviewId] = type;
        }
        localStorage.setItem('user_votes', JSON.stringify(votes));
    }

    function loadReviews() {
        const reviews = getReviews();
        reviewsContainer.innerHTML = ''; 

        if (reviews.length === 0) {
            showEmptyState();
        } else {
            reviews.forEach(review => renderReview(review, false));
        }
        updateReviewCount();
    }

    function renderReview(review, prepend) {
        // Remove empty state if it exists
        const emptyState = document.querySelector('.empty-state');
        if (emptyState) {
            emptyState.remove();
        }

        const formattedDate = new Date(review.timestamp).toLocaleDateString(undefined, {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });

        const initial = review.username.charAt(0).toUpperCase();
        const stars = '★'.repeat(review.rating) + '☆'.repeat(5 - review.rating);

        // Truncation Logic
        const maxLength = 150;
        const isLong = review.comment.length > maxLength;
        let commentDisplay = escapeHtml(review.comment);
        let readMoreHtml = '';

        if (isLong) {
            const truncatedText = escapeHtml(review.comment.substring(0, maxLength));
            const fullText = escapeHtml(review.comment);

            commentDisplay = `
                <span class="comment-short">${truncatedText}... </span>
                <span class="comment-full" style="display: none;">${fullText}</span>
            `;
            readMoreHtml = `<button class="read-more-btn">Read More</button>`;
        }

        // Vote Data
        const upvotes = review.upvotes || 0;
        const downvotes = review.downvotes || 0;
        const userVote = getUserVotes()[review.id]; // 'up', 'down', or undefined

        const reviewCard = document.createElement('div');
        reviewCard.className = 'review-card';
        reviewCard.innerHTML = `
            <div class="review-header">
                <div class="user-info">
                    <div class="avatar">${initial}</div>
                    <span class="username">${escapeHtml(review.username)}</span>
                </div>
                <span class="review-date">${formattedDate}</span>
            </div>
            <div class="review-stars" aria-label="${review.rating} stars">${stars}</div>
            <p class="review-text">${commentDisplay}</p>
            ${readMoreHtml}
            
            <div class="review-footer">
                <span class="vote-label">Was this review helpful?</span>
                <div class="vote-container">
                    <button class="vote-btn upvote ${userVote === 'up' ? 'active' : ''}" data-id="${review.id}">
                        <span>👍</span> <span class="count">${upvotes}</span>
                    </button>
                    <button class="vote-btn downvote ${userVote === 'down' ? 'active' : ''}" data-id="${review.id}">
                        <span>👎</span> <span class="count">${downvotes}</span>
                    </button>
                </div>
                <div class="vote-feedback">Thank you for your feedback!</div>
            </div>
        `;

        // -- Event Listeners --

        // Read More Toggle
        if (isLong) {
            const btn = reviewCard.querySelector('.read-more-btn');
            const shortSpan = reviewCard.querySelector('.comment-short');
            const fullSpan = reviewCard.querySelector('.comment-full');

            btn.addEventListener('click', () => {
                const isExpanded = fullSpan.style.display !== 'none';
                if (isExpanded) {
                    fullSpan.style.display = 'none';
                    shortSpan.style.display = 'inline';
                    btn.textContent = 'Read More';
                } else {
                    fullSpan.style.display = 'inline';
                    shortSpan.style.display = 'none';
                    btn.textContent = 'Show Less';
                }
            });
        }

        // Voting Logic
        const upBtn = reviewCard.querySelector('.vote-btn.upvote');
        const downBtn = reviewCard.querySelector('.vote-btn.downvote');
        const feedbackMsg = reviewCard.querySelector('.vote-feedback');

        const handleVote = (type) => {
            const currentVotes = getUserVotes();
            const currentVoteType = currentVotes[review.id];

            let newUpvotes = review.upvotes || 0;
            let newDownvotes = review.downvotes || 0;

            if (currentVoteType === type) {
                // Revoke vote
                if (type === 'up') newUpvotes--;
                if (type === 'down') newDownvotes--;
                saveUserVote(review.id, null);
                // Remove active class
                if (type === 'up') upBtn.classList.remove('active');
                if (type === 'down') downBtn.classList.remove('active');
            } else {
                // Change or new vote
                if (currentVoteType === 'up') newUpvotes--;
                if (currentVoteType === 'down') newDownvotes--;

                if (type === 'up') newUpvotes++;
                if (type === 'down') newDownvotes++;

                saveUserVote(review.id, type);

                // Update active classes
                upBtn.classList.toggle('active', type === 'up');
                downBtn.classList.toggle('active', type === 'down');

                showFeedback(feedbackMsg);
            }

            // Update Review Object
            review.upvotes = newUpvotes;
            review.downvotes = newDownvotes;
            updateReview(review);

            // Update UI Counts
            upBtn.querySelector('.count').textContent = newUpvotes;
            downBtn.querySelector('.count').textContent = newDownvotes;
        };

        upBtn.addEventListener('click', () => handleVote('up'));
        downBtn.addEventListener('click', () => handleVote('down'));

        if (prepend) {
            reviewsContainer.prepend(reviewCard);
        } else {
            reviewsContainer.appendChild(reviewCard);
        }
    }

    function showFeedback(element) {
        element.classList.add('show');
        setTimeout(() => {
            element.classList.remove('show');
        }, 3000);
    }

    function showEmptyState() {
        reviewsContainer.innerHTML = `
            <div class="empty-state">
                No reviews yet. Be the first to share your experience!
            </div>
        `;
    }

    function updateReviewCount() {
        const reviews = getReviews();
        reviewCountBadge.textContent = reviews.length;
    }

    function escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
});
