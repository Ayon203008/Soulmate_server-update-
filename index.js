const express = require('express');
const cors = require('cors');
const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');
const dotenv = require('dotenv');
dotenv.config();
const app = express();
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

const uri = process.env.MONGODB_URI || "mongodb+srv://marriage-server:BvmbchXG8evfoOa4@cluster0.gdkg7rw.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0";
const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  }
});
async function run() {
  try {
    await client.connect();
    console.log("MongoDB connected successfully.");

    const database = client.db("marriage-server");
    const bioDataCollection = database.collection("bioData");
    const favouriteCollection = database.collection("favourites");
    const premiumRequestCollection = database.collection("premiumRequests");
    const successStoriesCollection = database.collection("successStories"); // নতুন কালেকশন
    const ratingsCollection = database.collection("ratings");
    const contactRequestsCollection = database.collection('contactRequests');
    const paymentsCollection = database.collection('payments');
    const usersCollection = database.collection("users");
    // ===== Update biodata route =====
    app.put('/biodatas/:id', async (req, res) => {
      const { id } = req.params;
      const updateData = req.body;

      try {
        const filter = { _id: new ObjectId(id) };
        const updateDoc = { $set: updateData };
        const result = await bioDataCollection.updateOne(filter, updateDoc);
        if (result.modifiedCount > 0) {
          res.json({ success: true, message: 'Biodata updated successfully' });
        } else {
          res.json({ success: false, message: 'No changes made or biodata not found' });
        }
      } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to update biodata' });
      }
    });

    // Get premium biodatas (max 6)
    app.get('/premium-biodatas', async (req, res) => {
      try {
        const premiumData = await bioDataCollection
          .find({ role: 'premiumUser' })
          .limit(6)
          .toArray();
        res.json(premiumData);
      } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to fetch premium biodata' });
      }
    });

app.get('/users/role/:email', async (req, res) => {
  const { email } = req.params;

  try {
    const user = await bioDataCollection.findOne({ email });

    if (!user) {
      return res.send({ role: 'user', isAdmin: false }); // default values
    }

    return res.send({
      role: user.role || 'user',
      isAdmin: user.isAdmin || false,
    });
  } catch (error) {
    console.error('Error fetching user role:', error);
    return res.status(500).send({ role: 'user', isAdmin: false, error: 'Internal server error' });
  }
});



    app.get('/biodatas/by-custom-id/:id', async (req, res) => {
      const id = parseInt(req.params.id);
      try {
        const result = await bioDataCollection.findOne({ id: id });
        if (!result) {
          return res.status(404).json({ error: 'Biodata not found' });
        }
        res.json(result);
      } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to get biodata by custom id' });
      }
    });

    app.get('/biodatas/:id', async (req, res) => {
      const { id } = req.params;
      console.log("Received request for biodata with ID:", id); // <-- এটি যোগ করুন
      try {
        const result = await bioDataCollection.findOne({ _id: new ObjectId(id) });
        console.log("Query result:", result); 
        if (!result) {
          return res.status(404).json({ error: 'Biodata not found with this MongoDB ID' });
        }
        res.json(result);
      } catch (error) {
        console.error('Error fetching biodata by _id on server:', error);
        res.status(500).json({ error: 'Failed to get biodata (invalid ID format or server error)' });
      }
    });

    // Get all contact requests by user email


    app.get('/contact-requests', async (req, res) => {
      const { userEmail } = req.query;

      if (!userEmail) {
        return res.status(400).json({ success: false, message: 'Missing userEmail query' });
      }

      try {
        const requests = await contactRequestsCollection
          .find({ userEmail })
          .sort({ createdAt: -1 })
          .toArray();

        res.json(requests);
      } catch (error) {
        console.error('Failed to fetch contact requests:', error);
        res.status(500).json({ success: false, message: 'Failed to fetch contact requests' });
      }
    });

    app.get('/contact-requests/user/:email', async (req, res) => {
      const email = req.params.email;
      const requests = await contactRequestsCollection.find({ userEmail: email }).toArray();
      res.send(requests);
    });

    app.patch('/contact-requests/:id', async (req, res) => {
      const id = req.params.id;

      try {
        const result = await contactRequestsCollection.updateOne(
          { _id: new ObjectId(id) },
          { $set: { status: 'approved' } }
        );

        if (result.modifiedCount > 0) {
          res.json({ success: true, message: 'Request approved' });
        } else {
          res.json({ success: false, message: 'Request not found or already approved' });
        }
      } catch (error) {
        console.error('Approval Error:', error);
        res.status(500).json({ success: false, message: 'Server error' });
      }
    });

app.get('/contact-requests/all', async (req, res) => {
  try {

    const requests = await contactRequestsCollection
      .find({ status: { $ne: 'approved' } })
      .sort({ createdAt: -1 })
      .toArray();
    res.json(requests);
  } catch (error) {
    console.error('Failed to fetch all contact requests:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

  // Get similar biodatas by type
    app.get('/biodatas', async (req, res) => {
      const { type } = req.query;
      try {
        const result = await bioDataCollection
          .find({ biodataType: type })
          .limit(6)
          .toArray();
        res.json(result);
      } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to get similar biodatas' });
      }
    });

    // Add to favourite
    app.post('/favourites', async (req, res) => {
      const newFav = req.body;

      const exists = await favouriteCollection.findOne({
        userId: newFav.userId,
        biodataId: newFav.biodataId,
      });

      if (exists) {
        res.send({ message: 'Already exists' });
      } else {
        const result = await favouriteCollection.insertOne(newFav);
        res.send(result);
      }
    });

    app.get('/favourites/:email', async (req, res) => {
      const { email } = req.params;

      try {
        const favourites = await favouriteCollection
          .find({ userEmail: email })
          .toArray();

        // optional: populate biodata info if needed
        const populatedFavourites = await Promise.all(
          favourites.map(async (fav) => {
            const biodata = await bioDataCollection.findOne({ id: fav.biodataId });
            return { ...fav, biodata };
          })
        );

        res.json(populatedFavourites);
      } catch (error) {
        console.error('Failed to fetch favourites:', error);
        res.status(500).json({ error: 'Failed to fetch favourites' });
      }
    });



app.post('/contact-requests', async (req, res) => {
  const { biodataId, userEmail, paymentAmount } = req.body;

  if (!biodataId || !userEmail || !paymentAmount) {
    return res.status(400).json({ success: false, message: 'Missing required fields' });
  }
    const amount = Number(paymentAmount); 

  try {
    const requestDoc = {
      biodataId,
      userEmail,
        paymentAmount: amount,
      createdAt: new Date(),
    };
    await contactRequestsCollection.insertOne(requestDoc);

    const paymentDoc = {
      userEmail,
      biodataId,
      amount: amount,
      paidAt: new Date(),
      status: 'completed',  
    };
    await paymentsCollection.insertOne(paymentDoc);

    res.json({ success: true });
  } catch (err) {
    console.error('Contact request error:', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

    // Admin dashboard stats
app.get('/admin/stats', async (req, res) => {
  try {
    const totalBiodata = await bioDataCollection.countDocuments();
    const maleBiodata = await bioDataCollection.countDocuments({ biodataType: 'Male' });
    const femaleBiodata = await bioDataCollection.countDocuments({ biodataType: 'Female' });
    const premiumBiodata = await bioDataCollection.countDocuments({ role: 'premiumUser' });
    const totalRevenue = premiumBiodata * 10; 
    
    const paymentAggregation = await paymentsCollection.aggregate([
      { $match: { status: 'completed' } }, 
      { $group: { _id: null, totalAmount: { $sum: "$amount" } } }
    ]).toArray();

    const totalPaymentReceived = paymentAggregation.length > 0 ? paymentAggregation[0].totalAmount : 0;

    res.json({
      totalBiodata,
      maleBiodata,
      femaleBiodata,
      premiumBiodata,
      totalRevenue,
      totalPaymentReceived,   
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to fetch admin stats' });
  }
});


  // Request for premium access
    app.post('/premium-request', async (req, res) => {
      const request = req.body;

      const exists = await premiumRequestCollection.findOne({
        userEmail: request.userEmail,
        biodataId: request.biodataId,
      });

      if (exists) {
        res.send({ message: 'Already requested' });
      } else {
        const result = await premiumRequestCollection.insertOne(request);
        res.send(result);
      }
    });

    // Get biodata by user email
    app.get('/biodata/user/:email', async (req, res) => {
      const userEmail = req.params.email;

      try {
        const biodata = await bioDataCollection.findOne({ email: userEmail });
        if (!biodata) {
          return res.status(404).json({ message: "No biodata found for this user email" });
        }
        res.json(biodata);
      } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to get biodata by user email' });
      }
    });


// Delete a contact request by id
app.delete('/contact-requests/:id', async (req, res) => {
  const { id } = req.params;

  if (!ObjectId.isValid(id)) {
    return res.status(400).json({ success: false, message: 'Invalid ID format' });
  }

  try {
    const result = await contactRequestsCollection.deleteOne({ _id: new ObjectId(id) });

    if (result.deletedCount === 0) {
      return res.status(404).json({ success: false, message: 'Contact request not found' });
    }

    res.json({ success: true, message: 'Contact request deleted successfully' });
  } catch (error) {
    console.error('Failed to delete contact request:', error);
    res.status(500).json({ success: false, message: 'Server error while deleting' });
  }
});

    app.get('/allBiodatas', async (req, res) => {
      const { search = '', biodataType, division, minAge, maxAge, sortOrder = 'asc', page = 1, limit = 1000 } = req.query;

      const query = {};

      if (search) {
        query.$or = [
          { name: { $regex: search, $options: 'i' } },
          { email: { $regex: search, $options: 'i' } },
        ];
      }

      if (biodataType) query.biodataType = biodataType;
      if (division) query.permanentDivision = division;

      if (minAge || maxAge) {
        query.age = {};
        if (minAge) query.age.$gte = parseInt(minAge);
        if (maxAge) query.age.$lte = parseInt(maxAge);
      }

      const sort = { age: sortOrder === 'asc' ? 1 : -1 };
      const pageNum = parseInt(page);
      const limitNum = parseInt(limit);
      const skip = (pageNum - 1) * limitNum;

      try {
        const cursor = bioDataCollection.find(query).sort(sort).skip(skip).limit(limitNum);
        const results = await cursor.toArray();
        const totalCount = await bioDataCollection.countDocuments(query);

        // response একটা object এর মধ্যে biodatas array থাকবে
        res.json({
          totalCount,
          page: pageNum,
          totalPages: Math.ceil(totalCount / limitNum),
          biodatas: results,
        });
      } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to fetch biodatas' });
      }
    });


    app.patch('/premium-requests/:id', async (req, res) => {
      const { id } = req.params;
      const { approve } = req.body; // true or false

      try {
        if (approve) {
          
          const request = await premiumRequestCollection.findOne({ _id: new ObjectId(id) });
          if (!request) {
            return res.status(404).json({ message: 'Premium request not found' });
          }

          const biodataId = request.biodataId;

          const updateResult = await bioDataCollection.updateOne(
            { id: biodataId },
            { $set: { role: 'premiumUser' } }
          );

          if (updateResult.modifiedCount === 0) {
            return res.status(404).json({ message: 'Biodata not found or already premium' });
          }

          await premiumRequestCollection.deleteOne({ _id: new ObjectId(id) });

          res.json({ success: true, message: 'Premium request approved and biodata updated' });
        } else {
          await premiumRequestCollection.deleteOne({ _id: new ObjectId(id) });
          res.json({ success: true, message: 'Premium request rejected and deleted' });
        }
      } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
      }
    });

    app.delete('/favourites/:id', async (req, res) => {
      const { id } = req.params;

      try {
        const result = await favouriteCollection.deleteOne({ _id: new ObjectId(id) });

        if (result.deletedCount === 0) {
          return res.status(404).json({ error: 'Favourite not found' });
        }

        res.json({ message: 'Favourite deleted successfully' });
      } catch (error) {
        console.error('Failed to delete favourite:', error);
        res.status(500).json({ error: 'Failed to delete favourite' });
      }
    });


    app.get('/premium-requests', async (req, res) => {
      try {
        const requests = await premiumRequestCollection.find({}).toArray();
        res.json(requests);
      } catch (error) {
        console.error('Failed to fetch premium requests:', error);
        res.status(500).json({ error: 'Failed to fetch premium requests' });
      }
    });

    app.patch('/users/admin/:id', async (req, res) => {
      const { id } = req.params;

      try {
        const filter = { _id: new ObjectId(id) };
        const updateDoc = { $set: { isAdmin: true } };

        const result = await bioDataCollection.updateOne(filter, updateDoc);

        if (result.modifiedCount > 0) {
          res.json({ modifiedCount: result.modifiedCount });
        } else {
          res.status(404).json({ message: 'User not found or already admin' });
        }
      } catch (error) {
        console.error('Make admin error:', error);
        res.status(500).json({ error: 'Failed to make admin' });
      }
    });


   

    app.patch('/users/premium/:id', async (req, res) => {
  const { id } = req.params;
  const { numericId } = req.body; // e.g. 21, 22

  try {
    const filter = { _id: new ObjectId(id) };
    const updateDoc = { $set: { role: 'premiumUser' } };

    const userUpdateResult = await bioDataCollection.updateOne(filter, updateDoc);


    const requestUpdateResult = await premiumRequestsCollection.updateOne(
      { biodataId: numericId },
      { $set: { approved: true } }
    );

    if (userUpdateResult.modifiedCount > 0) {
      res.json({
        modifiedCount: userUpdateResult.modifiedCount,
        requestApproved: requestUpdateResult.modifiedCount > 0,
      });
    } else {
      res.status(404).json({ message: 'User not found or already premium' });
    }
  } catch (error) {
    console.error('Make premium error:', error);
    res.status(500).json({ error: 'Failed to make premium user' });
  }
});



    // Create new biodata with auto-increment id
    app.post("/biodatas", async (req, res) => {
      const newBiodata = req.body;

      try {
        const lastBiodata = await bioDataCollection
          .find({})
          .sort({ id: -1 })
          .limit(1)
          .toArray();
        let nextId = 1;
        if (lastBiodata.length > 0) {
          const lastId = parseInt(lastBiodata[0].id);
          if (!isNaN(lastId)) {
            nextId = lastId + 1;
          }
        }
        newBiodata.id = nextId;
        const result = await bioDataCollection.insertOne(newBiodata);
        res.send({
          insertedId: result.insertedId,
          id: nextId,
          success: true,
          message: "Biodata saved successfully!",
        });

      } catch (err) {
        console.error(err);
        res.status(500).send({ message: "Failed to save biodata" });
      }
    });

    // ===== Got Married Success Story POST =====
    app.post('/success-stories', async (req, res) => {
      const storyData = req.body;

      if (!storyData.marriageDate) {
        return res.status(400).send({ error: "marriageDate is required" });
      }
      try {
        const result = await successStoriesCollection.insertOne(storyData);
        res.status(201).send({ insertedId: result.insertedId, success: true });
      } catch (error) {
        console.error("Failed to insert success story:", error);
        res.status(500).send({ error: "Failed to save success story" });
      }
    });


    // Get all success stories, latest first
    app.get('/success-stories', async (req, res) => {
      try {
        // Sort by marriageDate descending (latest marriages first)
        const stories = await successStoriesCollection
          .find({})
          .sort({ marriageDate: -1 })  // descending order
          .toArray();
        res.json(stories);
      } catch (error) {
        console.error('Failed to fetch success stories:', error);
        res.status(500).json({ error: 'Failed to fetch success stories' });
      }
    });

    app.patch('/users/admin/:id', async (req, res) => {
      const { id } = req.params;

      try {
        const filter = { _id: new ObjectId(id) };
        const updateDoc = { $set: { isAdmin: true } };

        const result = await bioDataCollection.updateOne(filter, updateDoc);

        if (result.modifiedCount > 0) {
          res.json({ modifiedCount: result.modifiedCount });
        } else {
          res.status(404).json({ message: 'User not found or already admin' });
        }
      } catch (error) {
        console.error('Make admin error:', error);
        res.status(500).json({ error: 'Failed to make admin' });
      }
    });

    // ===== Ratings POST =====
    app.post('/ratings', async (req, res) => {
      const ratingData = req.body;
      try {
        const result = await ratingsCollection.insertOne(ratingData);
        res.status(201).send({ insertedId: result.insertedId, success: true });
      } catch (error) {
        console.error("Failed to insert rating:", error);
        res.status(500).send({ error: "Failed to save rating" });
      }
    });

    

    // Root route
    app.get('/', (req, res) => {
      res.send('Marriage Server is Running...');
    });

    app.listen(port, () => {
      console.log(`Server running on http://localhost:${port}`);
    });

  } catch (error) {
    console.error(error);
  }
}
run().catch(console.dir);
