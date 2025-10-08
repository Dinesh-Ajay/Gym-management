/**
 * Converts an array of objects to a CSV string and triggers a download.
 * @param {Array<Object>} data The array of objects to convert.
 * @param {string} filename The name of the file to download (e.g., 'members.csv').
 */
function downloadAsCSV(data, filename) {
    if (!data || data.length === 0) {
        showAlert('No data available to download.', 'destructive');
        return;
    }

    // Use the keys from the first object as the header
    const headers = Object.keys(data[0]);
    
    // Convert the array of objects to a CSV string
    const csvRows = [
        headers.join(','), // Header row
        ...data.map(row => 
            headers.map(fieldName => {
                let cell = row[fieldName] === null || row[fieldName] === undefined ? '' : String(row[fieldName]);
                // Escape commas and quotes
                cell = cell.replace(/"/g, '""');
                if (cell.includes(',')) {
                    cell = `"${cell}"`;
                }
                return cell;
            }).join(',')
        )
    ];
    
    const csvString = csvRows.join('\n');
    const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });

    // Create a link and trigger the download
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}