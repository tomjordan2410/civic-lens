const categories = [
    "Roads & Potholes",
    "Pavements & Accessibility",
    "Street Lighting",
    "Waste & Recycling",
    "Water & Drainage",
    "Parks & Green Spaces",
    "Traffic & Parking",
    "Public Transport",
    "Public Property & Facilities",
    "Graffiti & Vandalism",
    "Noise & Pollution",
    "Community Safety",
    "Animals & Pests",
    "Other",
];

export default function IssueFields({ title, setTitle, description, setDescription, category, setCategory }: { title: string; setTitle: (value: string) => void; description: string; setDescription: (value: string) => void; category: string; setCategory: (value: string) => void }) {
    return (
        <>
            <div className="mb-3">
                <label htmlFor="title" className="form-label">Title</label>
                <input
                    className="form-control"
                    required
                    type="text"
                    name="title"
                    maxLength={50}
                    placeholder="Give the post a title."
                    id="title"
                    value={title}
                    onChange={(event) => setTitle(event.target.value)}
                />
            </div>
            <div className="mb-3">
                <label htmlFor="description" className="form-label">Description</label>
                <textarea
                    className="form-control"
                    required
                    rows={3}
                    name="description"
                    maxLength={200}
                    id="description"
                    aria-describedby="description-help"
                    value={description}
                    onChange={(event) => setDescription(event.target.value)}
                />
                <div id="description-help" className="form-text">
                    Be sure to include relevant details. Maximum 200 characters.
                </div>
            </div>
            <div className="mb-4">
                <label htmlFor="category" className="form-label">Category</label>
                <select
                    className="form-select"
                    name="category"
                    id="category"
                    aria-describedby="category-help"
                    value={category}
                    onChange={(event) => setCategory(event.target.value)}
                >
                    <option value="" disabled>Choose a category</option>
                    {categories.map((option) => (
                        <option key={option} value={option}>{option}</option>
                    ))}
                </select>
                <div id="category-help" className="form-text">
                    Choose the category that best describes the issue.
                </div>
            </div>
        </>
    );
}
