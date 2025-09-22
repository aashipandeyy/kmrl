const File = require("../models/File");
const supabase = require("../config/supabase");

// Helper to validate supported file types based on mimetype
function getFileType(mimetype) {
    if (!mimetype) return null;
    if (mimetype.includes("pdf")) return "pdf";
    if (mimetype.includes("image")) return "image";
    if (mimetype.includes("officedocument") || mimetype.includes("msword") || mimetype.includes("wordprocessingml")) return "docx";
    return null;
}

exports.uploadFile = async (req, res) => {
    try {
        // Validate uploaded file presence
        if (!req.files || !req.files.file) {
            return res.status(400).json({ 
                success: false, 
                message: "No file uploaded" 
            });
        }

        const file = req.files.file;
        const originalname = file.name;
        const buffer = file.data; // Extract buffer of the uploaded file
        const mimetype = file.mimetype;
        const size = file.size;
        const fileName = req.body.filename || originalname;

        // Determine friendly fileType from mimetype
        const fileTypeOfFile = getFileType(mimetype);
        if (!fileTypeOfFile) {
            return res.status(400).json({ 
                success: false, 
                message: "Unsupported file type" 
            });
        }

        // Validate source
        const { source, metadata } = req.body;
        const validSources = ["email", "whatsapp", "scan", "manual"];
        if (!source || !validSources.includes(source)) {
            return res.status(400).json({ 
                success: false, 
                message: "Invalid or missing source" 
            });
        }

        // Compose unique path for Supabase storage
        const filePath = `uploads/${Date.now()}_${fileName}`;

        // Upload to Supabase
        const { data, error } = await supabase.storage
        .from(process.env.SUPABASE_BUCKET_NAME)
        .upload(filePath, buffer, { contentType: mimetype, upsert: false });

        if (error) {
            throw new Error(`Supabase upload error: ${error.message}`);
        }

        // Get public URL of uploaded file
        const { data: publicURL, error: urlError } = supabase.storage
        .from(process.env.SUPABASE_BUCKET_NAME)
        .getPublicUrl(filePath);
        console.log('Supabase public URL:', publicURL);
        if (urlError) {
            throw new Error(`Supabase public URL error: ${urlError.message}`);
        }

        // Save file metadata in MongoDB
        const fileDoc = await File.create({
        filename: fileName,
        fileUrl: publicURL.publicUrl,
        fileType: fileTypeOfFile,
        source,
        uploadedBy: req.user.id,
        status: "uploaded",
        metadata: {
            size,
            pages: metadata?.pages || null,
            language: metadata?.language || [],
        },
        createdAt: new Date(),
        });

        res.status(201).json({
        success: true,
        file: fileDoc,
        message: "File uploaded and metadata saved successfully.",
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ 
            success: false, 
            message: "File upload failed", error: error.message 
        });
    }
};



exports.getFileById = async (req, res) => {
    try {
        const file = await File.findById(req.params.id).populate("uploadedBy", "name email role department");
        if (!file) {
            return res.status(404).json({ 
                success: false, 
                message: "File not found" 
            });
        }
        res.json({ 
            success: true, 
            file 
        });
    } catch (error) {
        res.status(500).json({ 
            success: false, 
            message: "Error retrieving file", 
            error: error.message 
        });
    }
};

// List files with optional filters
exports.listFiles = async (req, res) => {
    try {
        const filters = {};
        if (req.query.department) filters["metadata.department"] = req.query.department;
        if (req.query.fileType) filters.fileType = req.query.fileType;
        if (req.query.status) filters.status = req.query.status;

        const files = await File.find(filters).populate("uploadedBy", "name email");
        res.json({ 
            success: true, 
            files 
        });
    } catch (error) {
        res.status(500).json({ 
            success: false, 
            message: "Error listing files", 
            error: error.message 
        });
    }
};

exports.deleteFile = async (req, res) => {
    try {
        const file = await File.findByIdAndDelete(req.params.id);
        if (!file) {
            return res.status(404).json({ 
                success: false, 
                message: "File not found" 
            });
        }
        // Optional: implement Supabase storage deletion if needed

        res.json({ 
            success: true, 
            message: "File metadata deleted" 
        });
    } catch (error) {
        res.status(500).json({ 
            success: false, 
            message: "Error deleting file", 
            error: error.message 
        });
    }
};
